#ifndef ATLAS_DISPLAY_H
#define ATLAS_DISPLAY_H
#include <stdint.h>
#include <stddef.h>
#include "atlas_input.h"
#define ATLAS_LCD_WIDTH 240
#define ATLAS_LCD_HEIGHT 280
#define ATLAS_LCD_PIXELS ((size_t)ATLAS_LCD_WIDTH * ATLAS_LCD_HEIGHT)
/* Pixel storage is RGB565; byte order sent to SPI controller is driver-specific. */
void atlas_display_render(uint16_t *pixels, size_t pixel_count, const atlas_state_t *state);
#endif
