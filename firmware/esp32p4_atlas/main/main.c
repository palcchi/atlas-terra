#include <stdint.h>
#include <stdlib.h>
#include "esp_log.h"
#include "esp_heap_caps.h"
#include "esp_timer.h"
#include "esp_psram.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "atlas_input.h"
#include "atlas_display.h"

static const char *TAG = "atlas_p4";
static uint32_t checksum(const uint16_t *p, size_t n) {
    uint32_t h = 2166136261u;
    for (size_t i = 0; i < n; ++i) { h ^= p[i]; h *= 16777619u; }
    return h;
}

void app_main(void) {
    ESP_LOGI(TAG, "Atlas P4 framebuffer bring-up; NO physical peripheral pins configured");
    ESP_LOGI(TAG, "PSRAM bytes: %zu", esp_psram_get_size());
    uint16_t *frame = heap_caps_malloc(ATLAS_LCD_PIXELS * sizeof(*frame), MALLOC_CAP_SPIRAM | MALLOC_CAP_8BIT);
    if (!frame) { ESP_LOGE(TAG, "PSRAM framebuffer allocation failed"); return; }
    atlas_state_t state;
    atlas_init(&state);
    atlas_display_render(frame, ATLAS_LCD_PIXELS, &state);
    uint32_t home = checksum(frame, ATLAS_LCD_PIXELS);
    atlas_wheel_press(&state);
    atlas_display_render(frame, ATLAS_LCD_PIXELS, &state);
    uint32_t menu = checksum(frame, ATLAS_LCD_PIXELS);
    if (home == menu) { ESP_LOGE(TAG, "Home/menu framebuffer unchanged"); free(frame); return; }
    ESP_LOGI(TAG, "Framebuffer self-test passed: home=%08lx menu=%08lx", (unsigned long)home, (unsigned long)menu);
    for (;;) {
        int64_t start = esp_timer_get_time();
        for (unsigned i=0; i<120; ++i) {
            atlas_wheel_step(&state, 1);
            atlas_display_render(frame, ATLAS_LCD_PIXELS, &state);
        }
        int64_t elapsed = esp_timer_get_time()-start;
        ESP_LOGI(TAG, "120 CPU-rendered frames: %lld us; checksum=%08lx (no panel transfer)", (long long)elapsed, (unsigned long)checksum(frame, ATLAS_LCD_PIXELS));
        vTaskDelay(pdMS_TO_TICKS(2000));
    }
}
