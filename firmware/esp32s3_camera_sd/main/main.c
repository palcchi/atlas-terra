/* Atlas M8, proof-of-concept camera->JPEG->microSD.
 *
 * WARNING: This is a candidate ESP32-S3 N8R8 custom-carrier GPIO plan,
 * NOT tested/approved for a specific DevKitC-1 header nor camera FPC SKU.
 * Supply via normal USB only; NEVER attach a battery to prototype GPIO.
 * GPIO43/44 are reallocated away from UART0 for SD; use native USB JTAG.
 * LCD is not driven by this probe; full shared-SPI arbitration is untested.
 */
#include <errno.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/stat.h>

#include "driver/gpio.h"
#include "driver/spi_master.h"
#include "driver/sdspi_host.h"
#include "esp_camera.h"
#include "esp_check.h"
#include "esp_log.h"
#include "esp_vfs_fat.h"
#include "sdmmc_cmd.h"
#include "atlas_photo.h"

#define ATLAS_LCD_CS GPIO_NUM_10
#define ATLAS_SD_CS GPIO_NUM_44
#define ATLAS_SD_MISO GPIO_NUM_43
#define ATLAS_SPI_MOSI GPIO_NUM_11
#define ATLAS_SPI_SCLK GPIO_NUM_12
static const char *TAG="atlas-m8-camera-sd";
static sdmmc_card_t *card;

static esp_err_t mount_sd_card(void) {
 /* CS for other SPI devices must idle HIGH before sdspi_mount. */
 ESP_RETURN_ON_ERROR(gpio_set_direction(ATLAS_LCD_CS,GPIO_MODE_OUTPUT),TAG,"LCD CS output");
 ESP_RETURN_ON_ERROR(gpio_set_level(ATLAS_LCD_CS,1),TAG,"LCD CS high");
 spi_bus_config_t bus={
  .mosi_io_num=ATLAS_SPI_MOSI,.miso_io_num=ATLAS_SD_MISO,
  .sclk_io_num=ATLAS_SPI_SCLK,.quadwp_io_num=-1,.quadhd_io_num=-1,
  .max_transfer_sz=4096
 };
 ESP_RETURN_ON_ERROR(spi_bus_initialize(SPI2_HOST,&bus,SPI_DMA_CH_AUTO),TAG,"SPI bus init");
 sdmmc_host_t host=SDSPI_HOST_DEFAULT();
 host.slot=SPI2_HOST;
 sdspi_device_config_t slot=SDSPI_DEVICE_CONFIG_DEFAULT();
 slot.gpio_cs=ATLAS_SD_CS;
 slot.host_id=SPI2_HOST;
 esp_vfs_fat_mount_config_t mount={
  .format_if_mount_failed=false,.max_files=3,.allocation_unit_size=16*1024
 };
 return esp_vfs_fat_sdspi_mount("/sdcard",&host,&slot,&mount,&card);
}

static esp_err_t initialize_camera(void) {
 camera_config_t cam={
  .pin_pwdn=-1,.pin_reset=-1,
  .pin_xclk=41,
  .pin_sccb_sda=6,.pin_sccb_scl=7,
  .pin_d0=1,.pin_d1=2,.pin_d2=14,.pin_d3=15,
  .pin_d4=16,.pin_d5=17,.pin_d6=18,.pin_d7=21,
  .pin_vsync=38,.pin_href=39,.pin_pclk=40,
  .xclk_freq_hz=20000000,
  .ledc_timer=LEDC_TIMER_0,.ledc_channel=LEDC_CHANNEL_0,
  .pixel_format=PIXFORMAT_JPEG,.frame_size=FRAMESIZE_QVGA,
  .jpeg_quality=15,.fb_count=1,
  .fb_location=CAMERA_FB_IN_PSRAM,
  .grab_mode=CAMERA_GRAB_WHEN_EMPTY
 };
 return esp_camera_init(&cam);
}

void app_main(void) {
 /* Mount is first so SD enters SPI mode before LCD transactions.
    This source does NOT initialize the LCD, button expander or audio. */
 esp_err_t status=mount_sd_card();
 if(status!=ESP_OK){
  ESP_LOGE(TAG,"SD mount failed: %s",esp_err_to_name(status));
  return;
 }
 if(mkdir("/sdcard/ATLAS",0775)!=0&&errno!=EEXIST){
  ESP_LOGE(TAG,"Create photo directory failed errno=%d",errno);
  return;
 }
 status=initialize_camera();
 if(status!=ESP_OK) {
  ESP_LOGE(TAG,"Camera not detected or init failed: %s",esp_err_to_name(status));
  return;
 }
 camera_fb_t *frame=esp_camera_fb_get();
 if(!frame){
  ESP_LOGE(TAG,"Camera did not return JPEG frame");
  return;
 }
 char path[240];
 int err=atlas_photo_save("/sdcard/ATLAS",frame->buf,frame->len,path,sizeof(path));
 esp_camera_fb_return(frame);
 if(err==0)ESP_LOGI(TAG,"JPEG file saved: %s",path);
 else ESP_LOGE(TAG,"JPEG file write failed code %d",err);
 /* Power-loss durable FAT commits, full JPEG decoder validation,
    repeated captures and hot-unplug handling are not implemented. */
}
