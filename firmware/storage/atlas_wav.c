#include "atlas_wav.h"
#include <limits.h>
#include <string.h>

static uint16_t le16(const uint8_t *p) {
    return (uint16_t)(p[0] | (uint16_t)p[1] << 8);
}

static uint32_t le32(const uint8_t *p) {
    return le16(p) | (uint32_t)le16(p + 2) << 16;
}

bool atlas_wav_open(FILE *stream, atlas_wav_format *result) {
    uint8_t chunk[16];
    if (!stream || !result || fseek(stream, 0, SEEK_END) != 0) return false;
    long size = ftell(stream);
    if (size < 12 || fseek(stream, 0, SEEK_SET) != 0 ||
        fread(chunk, 1, 12, stream) != 12 || memcmp(chunk, "RIFF", 4) ||
        memcmp(chunk + 8, "WAVE", 4)) return false;

    uint64_t limit = (uint64_t)le32(chunk + 4) + 8;
    if (limit < 12 || limit > (uint64_t)size) return false;
    atlas_wav_format format = {0};
    uint64_t data_offset = 0;
    uint32_t data_bytes = 0;
    for (uint64_t pos = 12; pos + 8 <= limit;) {
        if (fseek(stream, (long)pos, SEEK_SET) != 0 || fread(chunk, 1, 8, stream) != 8) return false;
        uint32_t bytes = le32(chunk + 4);
        pos += 8;
        uint64_t end = pos + bytes + (bytes & 1u);
        if (end > limit) return false;
        if (memcmp(chunk, "fmt ", 4) == 0) {
            if (format.rate || bytes < sizeof(chunk) || fread(chunk, 1, sizeof(chunk), stream) != sizeof(chunk)) return false;
            format.channels = le16(chunk + 2);
            format.rate = le32(chunk + 4);
            if (le16(chunk) != 1 || le16(chunk + 14) != 16 ||
                (format.channels != 1 && format.channels != 2) ||
                format.rate < 8000 || format.rate > 48000 ||
                le16(chunk + 12) != 2u * format.channels ||
                le32(chunk + 8) != 2u * format.channels * format.rate) return false;
        } else if (memcmp(chunk, "data", 4) == 0) {
            if (data_offset || !bytes) return false;
            data_offset = pos;
            data_bytes = bytes;
        }
        pos = end;
    }
    if (!data_offset || !format.rate || data_bytes % (2u * format.channels) != 0 ||
        fseek(stream, (long)data_offset, SEEK_SET) != 0) return false;
    format.frames = data_bytes / (2u * format.channels);
    *result = format;
    return true;
}
