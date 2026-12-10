/* Stationary SC2336 bring-up on Espressif's Function EV board v1.5. */
#include <errno.h>
#include <fcntl.h>
#include <inttypes.h>
#include <stdbool.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
#include "atlas_photo.h"
#include "esp_log.h"
#include "example_video_common.h"

#if CONFIG_EXAMPLE_FORMAT_STORAGE || CONFIG_EXAMPLE_FORMAT_STORAGE_IF_MOUNT_FAILED
#error "The capture probe must preserve existing card data."
#endif

#define PHOTO_DIR CONFIG_EXAMPLE_SDMMC_MOUNT_POINT "/ATLAS"
#define BUFFER_COUNT 2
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
    bool streaming = false;
    esp_err_t result = ESP_FAIL;
    if (ioctl(fd, VIDIOC_G_FMT, &fmt) < 0) goto done;
    fmt.fmt.pix.pixelformat = V4L2_PIX_FMT_RGB565;
    if (ioctl(fd, VIDIOC_S_FMT, &fmt) < 0 || ioctl(fd, VIDIOC_G_FMT, &fmt) < 0 ||
        fmt.fmt.pix.pixelformat != V4L2_PIX_FMT_RGB565) goto done;
    example_encoder_config_t config = {
        .width = fmt.fmt.pix.width, .height = fmt.fmt.pix.height,
        .pixel_format = fmt.fmt.pix.pixelformat, .quality = 80
    };
    if (example_encoder_init(&config, &encoder) != ESP_OK ||
        example_encoder_alloc_output_buffer(encoder, &jpeg, &capacity) != ESP_OK) goto done;
    if (ioctl(fd, VIDIOC_REQBUFS, &req) < 0 || req.count != BUFFER_COUNT) goto done;
    for (unsigned i = 0; i < BUFFER_COUNT; ++i) {
        struct v4l2_buffer b = {.index = i, .type = type, .memory = V4L2_MEMORY_MMAP};
        if (ioctl(fd, VIDIOC_QUERYBUF, &b) < 0) goto done;
        frames[i] = mmap(NULL, b.length, PROT_READ | PROT_WRITE, MAP_SHARED, fd, b.m.offset);
        if (!frames[i] || frames[i] == MAP_FAILED) goto done;
        lengths[i] = b.length;
        if (ioctl(fd, VIDIOC_QBUF, &b) < 0) goto done;
    }
    if (ioctl(fd, VIDIOC_STREAMON, &type) < 0) goto done;
    streaming = true;
    for (int i = 0; i < 3; ++i) {
        struct v4l2_buffer b = {.type = type, .memory = V4L2_MEMORY_MMAP};
        if (ioctl(fd, VIDIOC_DQBUF, &b) < 0 || b.index >= BUFFER_COUNT ||
            !b.bytesused || b.bytesused > lengths[b.index]) goto done;
        if (i == 2 && example_encoder_process(encoder, frames[b.index], b.bytesused,
                jpeg, capacity, &written) != ESP_OK) goto done;
        if (ioctl(fd, VIDIOC_QBUF, &b) < 0) goto done;
    }
    char path[240];
    if (written > capacity || atlas_photo_save(PHOTO_DIR, jpeg, written, path, sizeof(path)) != 0) goto done;
    ESP_LOGI(TAG, "Saved %s (%" PRIu32 " x %" PRIu32 ", %" PRIu32 " bytes)", path, config.width, config.height, written);
    result = ESP_OK;
done:
    if (streaming && ioctl(fd, VIDIOC_STREAMOFF, &type) < 0) result = ESP_FAIL;
    /* esp_video owns the capture buffers and releases them when the device closes. */
    if (jpeg) example_encoder_free_output_buffer(encoder, jpeg);
    if (encoder) example_encoder_deinit(encoder);
    return result;
}

void app_main(void)
{
    example_storage_handle_t storage;
    if (example_mount_fatfs_to_mmc(&storage) != ESP_OK) {
        ESP_LOGE(TAG, "Could not mount microSD");
        return;
    }
    if ((mkdir(PHOTO_DIR, 0775) == 0 || errno == EEXIST) && example_video_init() == ESP_OK) {
        int fd = open(ESP_VIDEO_MIPI_CSI_DEVICE_NAME, O_RDONLY);
        if (fd < 0 || capture(fd) != ESP_OK) ESP_LOGE(TAG, "Camera capture failed");
        if (fd >= 0) close(fd);
        example_video_deinit();
    } else {
        ESP_LOGE(TAG, "Photo directory or camera initialization failed");
    }
    if (example_unmount_fatfs_in_mmc(storage) != ESP_OK) ESP_LOGE(TAG, "SD unmount failed");
}
