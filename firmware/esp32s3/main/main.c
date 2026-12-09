/* Minimal USB-powered controls probe on ESP32-S3 DevKitC-1.
   GPIO choices provisional ONLY for this dev-kit setup, not final pin map.
   Active-low buttons connect to GND; NO battery or direct speaker drive. */
#include "atlas_input.h"
#include "driver/gpio.h"
#include "esp_log.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#define WHEEL_A GPIO_NUM_4
#define WHEEL_B GPIO_NUM_5
#define WHEEL_PUSH GPIO_NUM_6
#define SELECT_KEY GPIO_NUM_7
#define SHUTTER_KEY GPIO_NUM_15
#define TERRA_KEY GPIO_NUM_16
static const char *TAG="atlas-m0";
static void init_inputs(void){
  const gpio_config_t cfg={.pin_bit_mask=(1ULL<<4)|(1ULL<<5)|(1ULL<<6)|(1ULL<<7)|(1ULL<<15)|(1ULL<<16),
    .mode=GPIO_MODE_INPUT,.pull_up_en=GPIO_PULLUP_ENABLE,.pull_down_en=GPIO_PULLDOWN_DISABLE,.intr_type=GPIO_INTR_DISABLE};
  ESP_ERROR_CHECK(gpio_config(&cfg));
}
static int read_key(gpio_num_t pin){return gpio_get_level(pin)==0;}
void app_main(void){
  init_inputs();atlas_state_t state;atlas_init(&state);
  /* Software polling quadrature transitions; proof-of-input only. Rework with PCNT
     and suitable hardware debouncing for final design. */
  int last_a=gpio_get_level(WHEEL_A),last_b=gpio_get_level(WHEEL_B);
  uint32_t last_key_ms[4]={0};int old_key[4]={0};
  const gpio_num_t key_pins[4]={WHEEL_PUSH,SELECT_KEY,SHUTTER_KEY,TERRA_KEY};
  ESP_LOGI(TAG,"Atlas physical-input probe started; USB-powered DevKit only");
  for(;;){
    uint32_t now=(uint32_t)(esp_timer_get_time()/1000ULL);
    int a=gpio_get_level(WHEEL_A),b=gpio_get_level(WHEEL_B);
    if(a!=last_a && a==0 && b==last_b){
      atlas_wheel_step(&state,b?1:-1);
      ESP_LOGI(TAG,"wheel -> %s",atlas_app_name(state.selection));
    }
    last_a=a;last_b=b;
    for(int i=0;i<4;i++){
      int key=read_key(key_pins[i]);
      if(key!=old_key[i] && (uint32_t)(now-last_key_ms[i])>=35){
        old_key[i]=key;last_key_ms[i]=now;
        atlas_event_t e=ATLAS_EVENT_NONE;
        if(i==0 && key)e=atlas_wheel_press(&state);
        if(i==1 && key)e=atlas_select(&state);
        if(i==2 && key)e=atlas_shutter(&state,now);
        if(i==3)e=atlas_terra_button(&state,key);
        if(e!=ATLAS_EVENT_NONE)ESP_LOGI(TAG,"event=%d menu=%d app=%s",e,state.menu_open,atlas_app_name(state.active_app));
      }
    }
    vTaskDelay(pdMS_TO_TICKS(5));
  }
}
