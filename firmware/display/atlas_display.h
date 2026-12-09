#ifndef ATLAS_DISPLAY_H
#define ATLAS_DISPLAY_H
#include <stdint.h>
#include <stddef.h>
#include "atlas_input.h"

/* Landscape UI matching the horizontal Figma screen. ST7789 240 x 280
   glass is configured with swap_xy=true; physical rotation needs bench check. */
#define ATLAS_LCD_WIDTH 280
#define ATLAS_LCD_HEIGHT 240
#define ATLAS_LCD_PIXELS ((size_t)ATLAS_LCD_WIDTH * ATLAS_LCD_HEIGHT)
void atlas_display_render(uint16_t *pixels, size_t pixel_count, const atlas_state_t *state);
#endif
