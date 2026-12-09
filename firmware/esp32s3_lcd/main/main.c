/* Atlas M6 LCD + encoder bench app (ESP-IDF 5.3+).
   Specific target: ESP32-S3 DevKitC-1, Waveshare 1.69" LCD ST7789 SPI.
   USB dev-kit powered, 3.3V LCD supply ONLY. Not production pin mapping.
   No lithium cell, battery charging, or custom PCB attached.
*/
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "atlas_input.h"
#include "atlas_encoder.h"
#include "atlas_display.h"
#include "driver/gpio.h"
#include "driver/spi_master.h"
#include "esp_lcd_panel_io.h"
#include "esp_lcd_panel_ops.h"
#include "esp_lcd_panel_vendor.h"
#include "esp_heap_caps.h"
#include "esp_check.h"
#include "esp_timer.h"
#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/semphr.h"

#define GPIO_LCD_MOSI 11
#define GPIO_LCD_SCLK 12
#define GPIO_LCD_CS 10
#define GPIO_LCD_DC 9
#define GPIO_LCD_RST 8
#define GPIO_LCD_BL 13
#define WHEEL_A 4
#define WHEEL_B 5
#define WHEEL_PUSH 6
#define SELECT_KEY 7
#define SHUTTER_KEY 15
#define TERRA_KEY 16
#define STRIPE_ROWS 20
static const char *TAG="atlas-m6";
static SemaphoreHandle_t transfer_done;
static bool IRAM_ATTR color_done(esp_lcd_panel_io_handle_t io,
                                esp_lcd_panel_io_event_data_t *evt,void *ctx){
 (void)io;(void)evt;(void)ctx;
 BaseType_t wake=pdFALSE;
 xSemaphoreGiveFromISR(transfer_done,&wake);
 return wake==pdTRUE;
}
static void inputs_init(void){
 const gpio_config_t config={
  .pin_bit_mask=(1ULL<<WHEEL_A)|(1ULL<<WHEEL_B)|(1ULL<<WHEEL_PUSH)|
                (1ULL<<SELECT_KEY)|(1ULL<<SHUTTER_KEY)|(1ULL<<TERRA_KEY),
  .mode=GPIO_MODE_INPUT,.pull_up_en=GPIO_PULLUP_ENABLE,
  .pull_down_en=GPIO_PULLDOWN_DISABLE,.intr_type=GPIO_INTR_DISABLE};
 ESP_ERROR_CHECK(gpio_config(&config));
}
static esp_lcd_panel_handle_t lcd_init(void){
 gpio_config_t bl={.pin_bit_mask=1ULL<<GPIO_LCD_BL,.mode=GPIO_MODE_OUTPUT};
 ESP_ERROR_CHECK(gpio_config(&bl));
 ESP_ERROR_CHECK(gpio_set_level(GPIO_LCD_BL,0));
 spi_bus_config_t bus={
   .sclk_io_num=GPIO_LCD_SCLK,.mosi_io_num=GPIO_LCD_MOSI,.miso_io_num=-1,
   .quadwp_io_num=-1,.quadhd_io_num=-1,
   .max_transfer_sz=ATLAS_LCD_WIDTH*STRIPE_ROWS*2+8};
 ESP_ERROR_CHECK(spi_bus_initialize(SPI2_HOST,&bus,SPI_DMA_CH_AUTO));
 esp_lcd_panel_io_handle_t io=NULL;
 esp_lcd_panel_io_spi_config_t io_cfg={
   .dc_gpio_num=GPIO_LCD_DC,.cs_gpio_num=GPIO_LCD_CS,.pclk_hz=20*1000*1000,
   .lcd_cmd_bits=8,.lcd_param_bits=8,.spi_mode=0,
   .trans_queue_depth=1,.on_color_trans_done=color_done};
 ESP_ERROR_CHECK(esp_lcd_new_panel_io_spi((esp_lcd_spi_bus_handle_t)SPI2_HOST,&io_cfg,&io));
 esp_lcd_panel_handle_t panel=NULL;
 esp_lcd_panel_dev_config_t dev={
   .reset_gpio_num=GPIO_LCD_RST,.rgb_ele_order=LCD_RGB_ELEMENT_ORDER_RGB,.bits_per_pixel=16};
 ESP_ERROR_CHECK(esp_lcd_new_panel_st7789(io,&dev,&panel));
 ESP_ERROR_CHECK(esp_lcd_panel_reset(panel));
 ESP_ERROR_CHECK(esp_lcd_panel_init(panel));
 /* Logical 280x240 landscape from portrait 240x280 glass. */
 ESP_ERROR_CHECK(esp_lcd_panel_swap_xy(panel,true));
 ESP_ERROR_CHECK(esp_lcd_panel_invert_color(panel,true)); /* verify supplier's display variant */
 ESP_ERROR_CHECK(esp_lcd_panel_disp_on_off(panel,true));
 ESP_ERROR_CHECK(gpio_set_level(GPIO_LCD_BL,1));
 return panel;
}
static void lcd_render(esp_lcd_panel_handle_t panel,uint16_t *fb,uint16_t *stripe){
 /* Byte-swapped for SPI RGB565 MSB-first; adjust color ordering if required. */
 for(int y=0;y<ATLAS_LCD_HEIGHT;y+=STRIPE_ROWS){
  int rows=ATLAS_LCD_HEIGHT-y;
  if(rows>STRIPE_ROWS)rows=STRIPE_ROWS;
  for(int i=0;i<rows*ATLAS_LCD_WIDTH;i++){
   uint16_t c=fb[y*ATLAS_LCD_WIDTH+i];
   stripe[i]=(uint16_t)((c<<8)|(c>>8));
  }
  ESP_ERROR_CHECK(esp_lcd_panel_draw_bitmap(panel,0,y,ATLAS_LCD_WIDTH,y+rows,stripe));
  if(xSemaphoreTake(transfer_done,pdMS_TO_TICKS(2000))!=pdTRUE){
   ESP_LOGE(TAG,"LCD transfer timeout");abort();
  }
 }
}
void app_main(void){
 /* Full framebuffer requires 134400 bytes. PSRAM-equipped S3 preferred. */
 transfer_done=xSemaphoreCreateBinary();
 if(!transfer_done){ESP_LOGE(TAG,"semaphore allocation failed");abort();}
 uint16_t *fb=heap_caps_malloc(ATLAS_LCD_PIXELS*2,MALLOC_CAP_8BIT);
 uint16_t *stripe=heap_caps_malloc(ATLAS_LCD_WIDTH*STRIPE_ROWS*2,MALLOC_CAP_DMA|MALLOC_CAP_INTERNAL);
 if(!fb||!stripe){ESP_LOGE(TAG,"LCD frame buffer allocation failed");abort();}
 inputs_init();
 esp_lcd_panel_handle_t panel=lcd_init();
 atlas_state_t state;atlas_init(&state);
 atlas_encoder_t wheel;
 atlas_encoder_init(&wheel,gpio_get_level((gpio_num_t)WHEEL_A),gpio_get_level((gpio_num_t)WHEEL_B),0);
 int key_prev[4]={0},key_stable[4]={0};
 uint32_t changed_ms[4]={0};
 const int keys[]={WHEEL_PUSH,SELECT_KEY,SHUTTER_KEY,TERRA_KEY};
 bool dirty=true;
 ESP_LOGI(TAG,"Bench app running: wheel, menu, shutter, Terra. No photo/audio drivers.");
 for(;;){
  uint32_t now=(uint32_t)(esp_timer_get_time()/1000ULL);
  int step=atlas_encoder_feed(&wheel,
    gpio_get_level((gpio_num_t)WHEEL_A),gpio_get_level((gpio_num_t)WHEEL_B));
  if(step){atlas_wheel_step(&state,step);dirty=true;}
  for(int i=0;i<4;i++){
   int key=gpio_get_level((gpio_num_t)keys[i])==0;
   if(key!=key_prev[i]){key_prev[i]=key;changed_ms[i]=now;}
   if(key!=key_stable[i]&&(uint32_t)(now-changed_ms[i])>=30){
    key_stable[i]=key;atlas_event_t event=ATLAS_EVENT_NONE;
    if(i==0&&key)event=atlas_wheel_press(&state);
    if(i==1&&key)event=atlas_select(&state);
    if(i==2&&key)event=atlas_shutter(&state,now);
    if(i==3)event=atlas_terra_button(&state,key);
    if(event!=ATLAS_EVENT_NONE){ESP_LOGI(TAG,"input event %d",event);dirty=true;}
   }
  }
  if(dirty){atlas_display_render(fb,ATLAS_LCD_PIXELS,&state);lcd_render(panel,fb,stripe);dirty=false;}
  vTaskDelay(pdMS_TO_TICKS(5));
 }
}
