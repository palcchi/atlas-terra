#include "atlas_display.h"
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

/*
 * M7: A compact physical LCD rendering of the ORIGINAL Atlas left-side radial
 * menu. Based on the Figma 217x165 landscape screen geometry and viewer.js.
 * No LVGL, heap allocation, floating-point, or non-standard C dependencies.
 * Not pixel-identical to Figma: logo, typography, easing and camera texture
 * still require original asset export and physical LCD calibration.
 */
typedef struct { char glyph; uint8_t rows[7]; } glyph_t;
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
static uint16_t rgb(uint8_t r, uint8_t g, uint8_t b) {
 return (uint16_t)((((uint16_t)r & 248u) << 8)
                 | (((uint16_t)g & 252u) << 3) | ((uint16_t)b >> 3));
}
static void rect(uint16_t *dst,int x,int y,int w,int h,uint16_t color) {
 if(x<0){w+=x;x=0;} if(y<0){h+=y;y=0;}
 if(x>=ATLAS_LCD_WIDTH||y>=ATLAS_LCD_HEIGHT||w<=0||h<=0)return;
 if(x+w>ATLAS_LCD_WIDTH)w=ATLAS_LCD_WIDTH-x;
 if(y+h>ATLAS_LCD_HEIGHT)h=ATLAS_LCD_HEIGHT-y;
 for(int row=y;row<y+h;row++)
  for(int col=x;col<x+w;col++)dst[row*ATLAS_LCD_WIDTH+col]=color;
}
static void disc(uint16_t *dst,int cx,int cy,int radius,uint16_t color) {
 for(int y=cy-radius;y<=cy+radius;y++){
  if(y<0||y>=ATLAS_LCD_HEIGHT)continue;
  for(int x=cx-radius;x<=cx+radius;x++){
   if(x<0||x>=ATLAS_LCD_WIDTH)continue;
   int dx=x-cx,dy=y-cy;
   if(dx*dx+dy*dy<=radius*radius)dst[y*ATLAS_LCD_WIDTH+x]=color;
  }
 }
}
static void stroke(uint16_t *dst,int x0,int y0,int x1,int y1,int radius,uint16_t color) {
 int dx=x1>x0?x1-x0:x0-x1,sx=x0<x1?1:-1;
 int dy=-(y1>y0?y1-y0:y0-y1),sy=y0<y1?1:-1;
 int err=dx+dy;
 for(;;){
  disc(dst,x0,y0,radius,color);
  if(x0==x1&&y0==y1)break;
  int e2=2*err;
  if(e2>=dy){err+=dy;x0+=sx;}
  if(e2<=dx){err+=dx;y0+=sy;}
 }
}
static void pill(uint16_t *dst,int x,int y,int w,int h,uint16_t color) {
 int r=h/2;
 rect(dst,x+r,y,w-2*r,h,color);
 disc(dst,x+r,y+r,r,color);
 disc(dst,x+w-r,y+r,r,color);
}
static void text(uint16_t *dst,int x,int y,int scale,const char *s,uint16_t color) {
 if(!s)return;
 for(;*s;s++,x+=6*scale){
  const uint8_t *bits=NULL;
  for(size_t i=0;i<sizeof(font)/sizeof(font[0]);i++)
   if(font[i].glyph==*s){bits=font[i].rows;break;}
  if(!bits)continue;
  for(int row=0;row<7;row++)for(int col=0;col<5;col++)
   if(bits[row]&(1u<<(4-col)))
    rect(dst,x+col*scale,y+row*scale,scale,scale,color);
 }
}
static int label_width(const char *s,int scale) {
 int count=0;while(s && *s++){count++;}return count*6*scale;
}

/* Rotate a tiny capsule/text in integer fixed-point (Q10). This gives the
   native LCD the angled labels in Figma without an image blob or floating
   point; selected capsule stays horizontal at the visual focal point. */
static void rotated_pixel(uint16_t *dst,int cx,int cy,int lx,int ly,
                          int cos_q10,int sin_q10,uint16_t color){
 int x=cx+(lx*cos_q10-ly*sin_q10)/1024;
 int y=cy+(lx*sin_q10+ly*cos_q10)/1024;
 if(x>=0&&x<ATLAS_LCD_WIDTH&&y>=0&&y<ATLAS_LCD_HEIGHT)
  dst[y*ATLAS_LCD_WIDTH+x]=color;
}
static void rotated_label(uint16_t *dst,int cx,int cy,const char *name,
                          int cos_q10,int sin_q10,uint16_t bg,uint16_t ink){
 const int width=label_width(name,2)+16,height=25,r=height/2;
 for(int y=0;y<height;y++)for(int x=0;x<width;x++){
  int dx=x<r?x-r:(x>=width-r?x-(width-r-1):0);
  int dy=y<r?y-r:(y>=height-r?y-(height-r-1):0);
  if(dx*dx+dy*dy<=r*r)
   rotated_pixel(dst,cx,cy,x-width/2,y-height/2,cos_q10,sin_q10,bg);
 }
 int x0=8-width/2,y0=5-height/2;
 for(int glyph=0;name[glyph];glyph++){
  const uint8_t *bits=NULL;
  for(size_t i=0;i<sizeof(font)/sizeof(font[0]);i++)
   if(font[i].glyph==name[glyph]){bits=font[i].rows;break;}
  if(!bits)continue;
  for(int row=0;row<7;row++)for(int col=0;col<5;col++)
   if(bits[row]&(1u<<(4-col)))for(int yy=0;yy<2;yy++)for(int xx=0;xx<2;xx++)
    rotated_pixel(dst,cx,cy,x0+glyph*12+col*2+xx,y0+row*2+yy,
                  cos_q10,sin_q10,ink);
 }
}
static void menu(uint16_t *pixels,const atlas_state_t *state){
 const uint16_t charcoal=rgb(19,19,20);
 const uint16_t paper=rgb(238,238,236);
 const uint16_t orange=rgb(255,107,56);
 const uint16_t white=rgb(255,255,255);
 /* Original 217x165 display mapped to an inset horizontal 280x213 region. */
 rect(pixels,0,10,ATLAS_LCD_WIDTH,220,charcoal);
 rect(pixels,6,16,ATLAS_LCD_WIDTH-12,208,paper);
 /* Partial thick curves intentionally crop against the left LCD bezel. */
 stroke(pixels,1,84,18,58,8,charcoal);
 stroke(pixels,15,100,44,76,8,charcoal);
 stroke(pixels,2,204,17,221,8,charcoal);
 disc(pixels,13,145,3,orange);
 static const char *names[4]={"TERRA","CAMERA","MUSIC","ALBUM"};
 for(int i=0;i<4;i++){
  /* Relative visual stack: previous item above, two next items below,
     as in original Camera-selected reference. */
  int delta=(i-(int)state->selection+4)%4;
  if(delta>2)delta-=4;
  if(delta==0){
   int x=29,y=138;
   pill(pixels,x-7,y-6,label_width(names[i],2)+18,28,orange);
   text(pixels,x,y,2,names[i],white);
  }else if(delta==-1){
   rotated_label(pixels,51,112,names[i],928,-433,charcoal,white);
  }else if(delta==1){
   rotated_label(pixels,51,173,names[i],960,350,charcoal,white);
  }else{
   rotated_label(pixels,48,199,names[i],784,658,charcoal,white);
  }
 }
}
static void active_placeholder(uint16_t *pixels,const atlas_state_t *state){
 const uint16_t dark=rgb(22,22,22),orange=rgb(255,107,56);
 /* App destinations are deliberately not represented as working apps. */
 if(state->active_app==ATLAS_CAMERA)return; /* white Home */
 rect(pixels,0,0,5,ATLAS_LCD_HEIGHT,orange);
 text(pixels,36,38,3,"ATLAS",dark);
 text(pixels,36,118,3,
   state->active_app==ATLAS_TERRA?"TERRA":
   state->active_app==ATLAS_MUSIC?"MUSIC":"ALBUM",orange);
 text(pixels,36,194,1,"DEMO SCREEN",dark);
}
void atlas_display_render(uint16_t *pixels,size_t pixel_count,const atlas_state_t *state){
 if(!pixels||pixel_count<ATLAS_LCD_PIXELS||!state)return;
 const uint16_t white=rgb(255,255,255);
 for(size_t i=0;i<ATLAS_LCD_PIXELS;i++)pixels[i]=white;
 if(state->menu_open)menu(pixels,state);
 else active_placeholder(pixels,state);
}
