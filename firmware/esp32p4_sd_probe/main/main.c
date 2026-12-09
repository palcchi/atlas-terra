/* Reference-board-only storage probe, ESP32-P4 Function EV Board.
 * NOT approved for Atlas custom PCB. No format, writes, or hot unplug.
 */
#include <stdio.h>
#include <dirent.h>
#include "esp_log.h"
#include "atlas_wav.h"
#include "esp_vfs_fat.h"
#include "sdmmc_cmd.h"
#include "driver/sdmmc_host.h"
#include "sd_pwr_ctrl_by_on_chip_ldo.h"

static const char *TAG = "atlas_sd";
void app_main(void) {
    sd_pwr_ctrl_ldo_config_t power = { .ldo_chan_id = 4 };
    sd_pwr_ctrl_handle_t ctrl = NULL;
    esp_err_t ret = sd_pwr_ctrl_new_on_chip_ldo(&power, &ctrl);
    if (ret != ESP_OK) { ESP_LOGE(TAG, "SD power init: %s", esp_err_to_name(ret)); return; }
    sdmmc_host_t host = SDMMC_HOST_DEFAULT();
    host.slot = SDMMC_HOST_SLOT_0;
    host.max_freq_khz = SDMMC_FREQ_DEFAULT;
    host.pwr_ctrl_handle = ctrl;
    sdmmc_slot_config_t slot = {0};
    slot.width = 4;
    slot.cd = SDMMC_SLOT_NO_CD;
    slot.wp = SDMMC_SLOT_NO_WP;
    const esp_vfs_fat_sdmmc_mount_config_t mount = {
      .format_if_mount_failed = false, .max_files = 4, .allocation_unit_size = 0
    };
    sdmmc_card_t *card = NULL;
    ret = esp_vfs_fat_sdmmc_mount("/sdcard", &host, &slot, &mount, &card);
    if (ret != ESP_OK) {
        ESP_LOGE(TAG, "Card mount failed; never auto-format: %s", esp_err_to_name(ret));
        sd_pwr_ctrl_del_on_chip_ldo(ctrl);
        return;
    }
    sdmmc_card_print_info(stdout, card);
    DIR *dir = opendir("/sdcard");
    if (dir) {
      struct dirent *entry;
      unsigned count = 0;
      while (count < 128 && (entry = readdir(dir)) != NULL) {
          ESP_LOGI(TAG, "Directory entry: %s", entry->d_name);
          ++count;
      }
      closedir(dir);
    } else { ESP_LOGW(TAG, "Cannot open card directory"); }
    FILE *wav = fopen("/sdcard/atlas.wav", "rb");
    if (wav) {
        atlas_wav_format format;
        if (atlas_wav_open(wav, &format)) {
            ESP_LOGI(TAG, "PCM16 file: %u Hz, %u channels, %u frames",
                     (unsigned)format.rate, (unsigned)format.channels, (unsigned)format.frames);
        } else {
            ESP_LOGW(TAG, "atlas.wav is unsupported or truncated");
        }
        fclose(wav);
    }
    ret = esp_vfs_fat_sdcard_unmount("/sdcard", card);
    if (ret != ESP_OK) { ESP_LOGE(TAG, "Unmount failed: %s", esp_err_to_name(ret)); return; }
    sd_pwr_ctrl_del_on_chip_ldo(ctrl);
    ESP_LOGI(TAG, "Storage probe unmounted. Stop the board before removing the card.");
}
