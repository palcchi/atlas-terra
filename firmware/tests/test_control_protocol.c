#include "atlas_control_protocol.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>
int main(void){
 atlas_control_frame_t a={.sequence=250,.wheel_delta=-3,.buttons=0x0194,.flags=5},b={0};
 uint8_t wire[ATLAS_CONTROL_FRAME_BYTES];
 assert(atlas_control_encode(wire,&a)==0);
 assert(wire[0]==ATLAS_CONTROL_MAGIC);
 assert(wire[1]==ATLAS_CONTROL_VERSION);
 assert(atlas_control_decode(wire,&b)==0);
 assert(a.sequence==b.sequence&&a.wheel_delta==b.wheel_delta
        &&a.buttons==b.buttons&&a.flags==b.flags);
 wire[4]^=0x01;
 assert(atlas_control_decode(wire,&b)==-3);
 wire[4]^=0x01;wire[1]=2;
 assert(atlas_control_decode(wire,&b)==-2);
 assert(atlas_control_decode(NULL,&b)==-1);
 assert(atlas_control_encode(NULL,&a)==-1);
 puts("M9 companion packet encoding/CRC and framing: PASS");
 return 0;
}
