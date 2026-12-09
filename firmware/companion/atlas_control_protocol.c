#include "atlas_control_protocol.h"
#include <stddef.h>
uint8_t atlas_control_crc8(const uint8_t *bytes,size_t length){
 uint8_t crc=0;
 if(!bytes)return 0;
 for(size_t j=0;j<length;j++){
  crc=(uint8_t)(crc^bytes[j]);
  for(unsigned i=0;i<8;i++)
   if(crc&0x80u) crc=(uint8_t)(((unsigned)crc<<1)^0x07u);
   else crc=(uint8_t)((unsigned)crc<<1);
 }
 return crc;
}
int atlas_control_encode(uint8_t out[ATLAS_CONTROL_FRAME_BYTES],
                         const atlas_control_frame_t *frame){
 if(!out||!frame)return -1;
 out[0]=ATLAS_CONTROL_MAGIC;out[1]=ATLAS_CONTROL_VERSION;
 out[2]=frame->sequence;out[3]=(uint8_t)frame->wheel_delta;
 out[4]=(uint8_t)(frame->buttons&0xFFu);
 out[5]=(uint8_t)(frame->buttons>>8);out[6]=frame->flags;
 out[7]=atlas_control_crc8(out,7);
 return 0;
}
int atlas_control_decode(const uint8_t in[ATLAS_CONTROL_FRAME_BYTES],
                         atlas_control_frame_t *frame){
 if(!in||!frame)return -1;
 if(in[0]!=ATLAS_CONTROL_MAGIC||in[1]!=ATLAS_CONTROL_VERSION)return -2;
 if(atlas_control_crc8(in,7)!=in[7])return -3;
 *frame=(atlas_control_frame_t){
   .sequence=in[2],.wheel_delta=(int8_t)in[3],
   .buttons=(uint16_t)((uint16_t)in[4]|((uint16_t)in[5]<<8)),
   .flags=in[6]
 };
 return 0;
}
