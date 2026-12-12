/* SC2336 camera with the BOOT button as shutter on the Function EV board v1.5.2. */
#include <errno.h>
#include <fcntl.h>
#include <inttypes.h>
#include <stdbool.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/time.h>
#include <unistd.h>
#include "atlas_photo.h"
#include "driver/gpio.h"
#include "esp_log.h"
#include "example_video_common.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

#if !CONFIG_EXAMPLE_SELECT_ESP32P4_FUNCTION_EV_BOARD_V1_5 || !CONFIG_ESP32P4_SELECTS_REV_LESS_V3
#error "Build the GPIO35 shutter for the ESP32-P4 v1.5.2 evaluation board and pre-v3 chip."
#endif

#if CONFIG_EXAMPLE_FORMAT_STORAGE || CONFIG_EXAMPLE_FORMAT_STORAGE_IF_MOUNT_FAILED
#error "The capture probe must preserve existing card data."
#endif

#define PHOTO_DIR CONFIG_EXAMPLE_SDMMC_MOUNT_POINT "/ATLAS"
#define SHUTTER_GPIO GPIO_NUM_35
#define BUFFER_COUNT 2
#define WARMUP_FRAMES 2
static const char *TAG = "atlas-camera";

static esp_err_t capture(int fd)
{
    example_encoder_handle_t encoder = NULL;
    uint8_t *jpeg = NULL;
    uint32_t capacity = 0, written = 0;
    void *frames[BUFFER_COUNT] = {0};
    size_t lengths[BUFFER_COUNT] = {0};
    int type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    struct v4l2_format fmt = {.type = type};
    struct v4l2_requestbuffers req = {.type = type, .memory = V4L2_MEMORY_MMAP, .count = BUFFER_COUNT};
    struct timeval frame_timeout = {.tv_sec = 2};
    bool streaming = false;
    esp_err_t result = ESP_FAIL;
    const char *stage = "camera format";
    if (ioctl(fd, VIDIOC_G_FMT, &fmt) < 0) goto done;
    fmt.fmt.pix.pixelformat = V4L2_PIX_FMT_RGB565;
    if (ioctl(fd, VIDIOC_S_FMT, &fmt) < 0 || ioctl(fd, VIDIOC_G_FMT, &fmt) < 0 ||
        fmt.fmt.pix.pixelformat != V4L2_PIX_FMT_RGB565) goto done;
    example_encoder_config_t config = {
        .width = fmt.fmt.pix.width, .height = fmt.fmt.pix.height,
        .pixel_format = fmt.fmt.pix.pixelformat, .quality = 80
    };
    stage = "JPEG encoder setup";
    if (example_encoder_init(&config, &encoder) != ESP_OK ||
        example_encoder_alloc_output_buffer(encoder, &jpeg, &capacity) != ESP_OK) goto done;
    stage = "capture buffer setup";
    if (ioctl(fd, VIDIOC_REQBUFS, &req) < 0 || req.count != BUFFER_COUNT) goto done;
    for (unsigned i = 0; i < BUFFER_COUNT; ++i) {
        struct v4l2_buffer b = {.index = i, .type = type, .memory = V4L2_MEMORY_MMAP};
        if (ioctl(fd, VIDIOC_QUERYBUF, &b) < 0) goto done;
        frames[i] = mmap(NULL, b.length, PROT_READ | PROT_WRITE, MAP_SHARED, fd, b.m.offset);
        if (!frames[i] || frames[i] == MAP_FAILED) goto done;
        lengths[i] = b.length;
        if (ioctl(fd, VIDIOC_QBUF, &b) < 0) goto done;
    }
    stage = "stream startup";
    if (ioctl(fd, VIDIOC_S_DQBUF_TIMEOUT, &frame_timeout) < 0) goto done;
    if (ioctl(fd, VIDIOC_STREAMON, &type) < 0) goto done;
    streaming = true;
    for (int i = 0; i <= WARMUP_FRAMES; ++i) {
        struct v4l2_buffer b = {.type = type, .memory = V4L2_MEMORY_MMAP};
        stage = "frame dequeue (2 s timeout per frame)";
        if (ioctl(fd, VIDIOC_DQBUF, &b) < 0 || b.index >= BUFFER_COUNT ||
            (b.flags & V4L2_BUF_FLAG_ERROR) ||
            !b.bytesused || b.bytesused > lengths[b.index]) goto done;
        if (i == WARMUP_FRAMES) {
            stage = "JPEG encoding";
            if (example_encoder_process(encoder, frames[b.index], b.bytesused,
                    jpeg, capacity, &written) != ESP_OK || written > capacity) goto done;
        } else {
            stage = "capture buffer requeue";
            if (ioctl(fd, VIDIOC_QBUF, &b) < 0) goto done;
        }
    }
    stage = "stream shutdown";
    if (ioctl(fd, VIDIOC_STREAMOFF, &type) < 0) goto done;
    streaming = false;
    char path[240];
    stage = "microSD write";
    int status = atlas_photo_save(PHOTO_DIR, jpeg, written, path, sizeof(path));
    if (status != 0) {
        ESP_LOGE(TAG, "Photo storage error: %d", status);
        goto done;
    }
    ESP_LOGI(TAG, "Saved %s (%" PRIu32 " x %" PRIu32 ", %" PRIu32 " bytes)", path, config.width, config.height, written);
    result = ESP_OK;
done:
    if (result != ESP_OK) ESP_LOGE(TAG, "Capture failed at %s", stage);
    if (streaming && ioctl(fd, VIDIOC_STREAMOFF, &type) < 0) {
        ESP_LOGE(TAG, "Stream cleanup failed");
    }
    /* esp_video owns the capture buffers and releases them when the device closes. */
    if (jpeg) example_encoder_free_output_buffer(encoder, jpeg);
    if (encoder) example_encoder_deinit(encoder);
    return result;
}

/* Return false if cleanup failed and the next attempt cannot start cleanly. */
static bool take_photo(void)
{
    example_storage_handle_t storage;
    if (example_mount_fatfs_to_mmc(&storage) != ESP_OK) {
        ESP_LOGE(TAG, "Could not mount microSD");
        return true;
    }
    bool can_retry = true;
    struct stat directory;
    if ((mkdir(PHOTO_DIR, 0775) < 0 && errno != EEXIST) ||
        stat(PHOTO_DIR, &directory) < 0 || !S_ISDIR(directory.st_mode)) {
        ESP_LOGE(TAG, "Could not open photo directory %s", PHOTO_DIR);
    } else if (example_video_init() == ESP_OK) {
        int fd = open(ESP_VIDEO_MIPI_CSI_DEVICE_NAME, O_RDONLY);
        if (fd < 0) {
            ESP_LOGE(TAG, "Could not open CSI camera (errno %d)", errno);
        } else {
            capture(fd);
            if (close(fd) < 0) {
                ESP_LOGE(TAG, "Camera close failed");
                can_retry = false;
            }
        }
        if (example_video_deinit() != ESP_OK) {
            ESP_LOGE(TAG, "Camera deinit failed");
            can_retry = false;
        }
    } else {
        ESP_LOGE(TAG, "Camera initialization failed");
    }
    if (example_unmount_fatfs_in_mmc(storage) != ESP_OK) {
        ESP_LOGE(TAG, "SD unmount failed");
        can_retry = false;
    }
    return can_retry;
}

static void wait_for_shutter_level(int level)
{
    /* Require four matching samples across at least 30 ms for both edges. */
    const TickType_t sample_interval = pdMS_TO_TICKS(10) + 1;
    unsigned stable_samples = 0;
    while (stable_samples < 4) {
        if (gpio_get_level(SHUTTER_GPIO) == level) {
            ++stable_samples;
        } else {
            stable_samples = 0;
        }
        if (stable_samples < 4) vTaskDelay(sample_interval);
    }
}

void app_main(void)
{
    const gpio_config_t shutter = {
        .pin_bit_mask = 1ULL << SHUTTER_GPIO,
        .mode = GPIO_MODE_INPUT,
        .pull_up_en = GPIO_PULLUP_ENABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE,
    };
    ESP_ERROR_CHECK(gpio_config(&shutter));
    for (;;) {
        wait_for_shutter_level(1);
        ESP_LOGI(TAG, "Ready: press BOOT to take a photo");
        wait_for_shutter_level(0);
        if (!take_photo()) {
            ESP_LOGE(TAG, "Shutter stopped after cleanup failure. Reset to retry.");
            return;
        }
    }
}
