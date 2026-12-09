#include "atlas_input.h"
#include "atlas_display.h"
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
static uint64_t checksum(const uint16_t *p) {
 uint64_t h=1469598103934665603ull;
 for(size_t i=0;i<ATLAS_LCD_PIXELS;i++){h^=p[i];h*=1099511628211ull;}
 return h;
}
int main(void) {
 atlas_state_t state;atlas_init(&state);
 uint16_t *fb=calloc(ATLAS_LCD_PIXELS+3,sizeof(uint16_t));assert(fb);
 fb[ATLAS_LCD_PIXELS]=0xCAFE;fb[ATLAS_LCD_PIXELS+1]=0xBEEF;
 atlas_display_render(fb,ATLAS_LCD_PIXELS,&state);
 const uint16_t home=fb[0];
 for(size_t i=0;i<ATLAS_LCD_PIXELS;i++)assert(fb[i]==home);
 uint64_t home_hash=checksum(fb);
 assert(atlas_wheel_press(&state)==ATLAS_EVENT_MENU_OPENED);
 atlas_display_render(fb,ATLAS_LCD_PIXELS,&state);
 assert(fb[0]==home); /* white letterbox margin */
 assert(fb[100*ATLAS_LCD_WIDTH+100]!=home); /* Figma-inspired light menu canvas */
 assert(fb[145*ATLAS_LCD_WIDTH+13]!=home); /* orange accent */
 uint64_t camera_hash=checksum(fb);
 assert(camera_hash!=home_hash);
 assert(atlas_wheel_step(&state,1)==ATLAS_EVENT_SELECTION_CHANGED);
 assert(state.selection==ATLAS_MUSIC);
 atlas_display_render(fb,ATLAS_LCD_PIXELS,&state);
 uint64_t music_hash=checksum(fb);
 assert(music_hash!=camera_hash);
 assert(atlas_wheel_step(&state,1)==ATLAS_EVENT_SELECTION_CHANGED);
 atlas_display_render(fb,ATLAS_LCD_PIXELS,&state);
 assert(checksum(fb)!=music_hash);
 assert(atlas_select(&state)==ATLAS_EVENT_APP_LAUNCHED);
 atlas_display_render(fb,ATLAS_LCD_PIXELS,&state);
 assert(checksum(fb)!=home_hash); /* Album is marked a placeholder */
 assert(atlas_shutter(&state,1000)==ATLAS_EVENT_SHUTTER);
 assert(atlas_shutter(&state,1100)==ATLAS_EVENT_HOME);
 atlas_display_render(fb,ATLAS_LCD_PIXELS,&state);
 assert(checksum(fb)==home_hash);
 assert(fb[ATLAS_LCD_PIXELS]==0xCAFE&&fb[ATLAS_LCD_PIXELS+1]==0xBEEF);
 atlas_display_render(fb,ATLAS_LCD_PIXELS-1,&state);
 assert(fb[ATLAS_LCD_PIXELS]==0xCAFE);
 atlas_display_render(NULL,ATLAS_LCD_PIXELS,&state);
 atlas_display_render(fb,ATLAS_LCD_PIXELS,NULL);
 free(fb);
 puts("Atlas M7 landscape radial RGB565 tests: PASS");
 return 0;
}
