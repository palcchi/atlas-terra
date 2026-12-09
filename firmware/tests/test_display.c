#include "atlas_input.h"
#include "atlas_display.h"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
int main(void){
 atlas_state_t s; atlas_init(&s);
 uint16_t *fb=calloc(ATLAS_LCD_PIXELS+4,sizeof(uint16_t));assert(fb);
 fb[ATLAS_LCD_PIXELS]=0xCAFE;fb[ATLAS_LCD_PIXELS+1]=0xCAFE;
 atlas_display_render(fb,ATLAS_LCD_PIXELS,&s);
 uint16_t home=fb[0];
 for(size_t i=0;i<ATLAS_LCD_PIXELS;i++)assert(fb[i]==home);
 atlas_wheel_press(&s);
 atlas_display_render(fb,ATLAS_LCD_PIXELS,&s);
 assert(fb[0]!=home);
 uint16_t selected=fb[134*ATLAS_LCD_WIDTH+26];assert(selected!=home);
 atlas_wheel_step(&s,1);
 atlas_display_render(fb,ATLAS_LCD_PIXELS,&s);
 assert(fb[134*ATLAS_LCD_WIDTH+26]==home);
 assert(fb[178*ATLAS_LCD_WIDTH+26]==selected);
 assert(fb[ATLAS_LCD_PIXELS]==0xCAFE&&fb[ATLAS_LCD_PIXELS+1]==0xCAFE);
 uint16_t before=fb[0];atlas_display_render(fb,10,&s);assert(fb[0]==before);
 free(fb);puts("Atlas LCD framebuffer tests: PASS");return 0;
}
