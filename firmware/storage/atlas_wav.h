#ifndef ATLAS_WAV_H
#define ATLAS_WAV_H
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t rate;
    uint32_t frames;
    uint16_t channels;
} atlas_wav_format;

/* PCM16 LE mono or stereo. Success leaves the stream at the first PCM frame. */
bool atlas_wav_open(FILE *stream, atlas_wav_format *result);
#endif
