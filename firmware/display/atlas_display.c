#include "atlas_display.h"
#include <stdbool.h>
#include <string.h>
typedef struct { char ch; uint8_t bits[7]; } glyph_t;
static const glyph_t font[] = {
 {'A',{14,17,17,31,17,17,17}}, {'B',{30,17,17,30,17,17,30}},
 {'C',{14,17,16,16,16,17,14}}, {'D',{30,17,17,17,17,17,30}},
 {'E',{31,16,16,30,16,16,31}}, {'F',{31,16,16,30,16,16,16}},
 {'G',{14,17,16,23,17,17,14}}, {'H',{17,17,17,31,17,17,17}},
 {'I',{31,4,4,4,4,4,31}}, {'J',{7,2,2,2,18,18,12}},
 {'K',{17,18,20,24,20,18,17}}, {'L',{16,16,16,16,16,16,31}},
 {'M',{17,27,21,21,17,17,17}}, {'N',{17,25,21,19,17,17,17}},
 {'O',{14,17,17,17,17,17,14}}, {'P',{30,17,17,30,16,16,16}},
 {'Q',{14,17,17,17,21,18,13}}, {'R',{30,17,17,30,20,18,17}},
 {'S',{15,16,16,14,1,1,30}}, {'T',{31,4,4,4,4,4,4}},
 {'U',{17,17,17,17,17,17,14}}, {'V',{17,17,17,17,17,10,4}},
 {'W',{17,17,17,21,21,21,10}}, {'X',{17,17,10,4,10,17,17}},
 {'Y',{17,17,10,4,4,4,4}}, {'Z',{31,1,2,4,8,16,31}},
 {' ',{0,0,0,0,0,0,0}}, {'-',{0,0,0,31,0,0,0}}
};
static uint16_t rgb(uint8_t r,uint8_t g,uint8_t b){
 return (uint16_t)(((r&248)<<8)|((g&252)<<3)|(b>>3));
}
static void rect(uint16_t *dst,int x,int y,int w,int h,uint16_t color){
 if(x<0){w+=x;x=0;}if(y<0){h+=y;y=0;}
 if(x>=ATLAS_LCD_WIDTH||y>=ATLAS_LCD_HEIGHT||w<=0||h<=0)return;
 if(x+w>ATLAS_LCD_WIDTH)w=ATLAS_LCD_WIDTH-x;
 if(y+h>ATLAS_LCD_HEIGHT)h=ATLAS_LCD_HEIGHT-y;
 for(int row=y;row<y+h;row++)for(int col=x;col<x+w;col++)dst[row*ATLAS_LCD_WIDTH+col]=color;
}
static void text(uint16_t *dst,int x,int y,int scale,const char *s,uint16_t color){
 for(;*s;s++,x+=6*scale){
  const uint8_t *bits=NULL;
  for(size_t i=0;i<sizeof(font)/sizeof(font[0]);i++)if(font[i].ch==*s){bits=font[i].bits;break;}
  if(!bits)continue;
  for(int row=0;row<7;row++)for(int col=0;col<5;col++)
   if(bits[row]&(1u<<(4-col)))rect(dst,x+col*scale,y+row*scale,scale,scale,color);
 }
}
void atlas_display_render(uint16_t *pixels,size_t pixel_count,const atlas_state_t *state){
 if(!pixels||pixel_count<ATLAS_LCD_PIXELS||!state)return;
 const uint16_t white=rgb(255,255,255),black=rgb(21,21,24),orange=rgb(255,108,54);
 for(size_t i=0;i<ATLAS_LCD_PIXELS;i++)pixels[i]=white;
 /* Bench UI is NOT original Figma radial design. Match Figma only after asset export. */
 if(state->menu_open){
  rect(pixels,0,0,7,ATLAS_LCD_HEIGHT,black);
  rect(pixels,7,126,5,26,orange);
  text(pixels,43,26,3,"ATLAS",black);
  const char *names[]={"TERRA","CAMERA","MUSIC","ALBUM"};
  for(int i=0;i<4;i++){
   int y=81+i*44;
   bool selected=state->selection==(atlas_app_t)i;
   if(selected)rect(pixels,24,y-11,198,37,orange);
   text(pixels,44,y,2,names[i],selected?white:black);
  }
  text(pixels,30,258,1,"WHEEL TO BROWSE",black);
 }else if(state->active_app!=ATLAS_CAMERA){
  text(pixels,42,112,3,"ATLAS",black);
  text(pixels,56,162,2,
    state->active_app==ATLAS_TERRA?"TERRA":state->active_app==ATLAS_MUSIC?"MUSIC":"ALBUM",orange);
 }
}
