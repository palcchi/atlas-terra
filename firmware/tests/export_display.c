/* Generate RGB portable pixmaps of the actual C renderer, not mock drawings.
   Run in target output directory after compiling with atlas_input.c and atlas_display.c. */
#include "atlas_input.h"
#include "atlas_display.h"
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
static void export_ppm(const char *name,const atlas_state_t *state,uint16_t *pixels){
 atlas_display_render(pixels,ATLAS_LCD_PIXELS,state);
 FILE *file=fopen(name,"wb");
 if(!file){perror(name);exit(1);}
 if(fprintf(file,"P6\n%d %d\n255\n",ATLAS_LCD_WIDTH,ATLAS_LCD_HEIGHT)<0)exit(2);
 for(size_t i=0;i<ATLAS_LCD_PIXELS;i++){
  uint16_t c=pixels[i];
  uint8_t rgb[3]={
   (uint8_t)((((c>>11)&31u)*255u)/31u),
   (uint8_t)((((c>>5)&63u)*255u)/63u),
   (uint8_t)(((c&31u)*255u)/31u)
  };
  if(fwrite(rgb,1,3,file)!=3u)exit(3);
 }
 if(fclose(file)!=0)exit(4);
}
int main(void){
 uint16_t *pixels=malloc(ATLAS_LCD_PIXELS*sizeof(uint16_t));
 if(!pixels)return 1;
 atlas_state_t state;atlas_init(&state);
 export_ppm("atlas-m7-home.ppm",&state,pixels);
 atlas_wheel_press(&state);
 export_ppm("atlas-m7-menu-camera.ppm",&state,pixels);
 atlas_wheel_step(&state,1);
 export_ppm("atlas-m7-menu-music.ppm",&state,pixels);
 atlas_select(&state);
 export_ppm("atlas-m7-music-placeholder.ppm",&state,pixels);
 free(pixels);
 puts("Exported four images of the actual native RGB565 renderer.");
 return 0;
}
