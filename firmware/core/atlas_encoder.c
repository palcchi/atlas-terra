#include "atlas_encoder.h"
#include <stddef.h>
static uint8_t sample(int a,int b) {
 return (uint8_t)(((a?1u:0u)<<1)|(b?1u:0u));
}
void atlas_encoder_init(atlas_encoder_t *decoder,int a,int b,int invert){
 if(!decoder)return;
 decoder->previous_ab=sample(a,b);
 decoder->accumulated=0;
 decoder->direction_sign=(int8_t)(invert?-1:1);
}
int atlas_encoder_feed(atlas_encoder_t *decoder,int a,int b){
 static const int8_t transition[16]={
   0, 1,-1, 0,
  -1, 0, 0, 1,
   1, 0, 0,-1,
   0,-1, 1, 0
 };
 if(!decoder)return 0;
 uint8_t now=sample(a,b),old=decoder->previous_ab;
 if(now==old)return 0;
 decoder->previous_ab=now;
 /* Two bits switched simultaneously: missed samples or wiring noise. */
 if((old^now)==3u){decoder->accumulated=0;return 0;}
 decoder->accumulated=(int8_t)(decoder->accumulated+transition[old*4u+now]);
 if(decoder->accumulated>=4){decoder->accumulated=0;return decoder->direction_sign;}
 if(decoder->accumulated<=-4){decoder->accumulated=0;return -decoder->direction_sign;}
 return 0;
}
