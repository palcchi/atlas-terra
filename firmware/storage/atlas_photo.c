#include "atlas_photo.h"
#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <sys/stat.h>

int atlas_photo_save(const char *directory,const uint8_t *jpeg,size_t length,
                     char *out_path,size_t out_capacity) {
 if(!directory||!jpeg||length<4||length>ATLAS_MAX_JPEG_BYTES) return -1;
 if(jpeg[0]!=0xFF||jpeg[1]!=0xD8||
    jpeg[length-2]!=0xFF||jpeg[length-1]!=0xD9) return -2;
 if(out_path&&out_capacity==0) return -3;
 struct stat st;
 if(stat(directory,&st)!=0) return -4;
 char complete[240],temp[240];
 for(unsigned index=1;index<=99999;index++) {
  int n=snprintf(complete,sizeof(complete),"%s/IMG%05u.JPG",directory,index);
  int t=snprintf(temp,sizeof(temp),"%s/IMG%05u.TMP",directory,index);
  if(n<=0||t<=0||(size_t)n>=sizeof(complete)||(size_t)t>=sizeof(temp))return -5;
  /* Never overwrite an existing photo, even if a prior capture was interrupted. */
  if(stat(complete,&st)==0)continue;
  if(errno!=ENOENT)return -6;
  if(stat(temp,&st)==0)continue; /* Preserve interrupted captures and allocate another slot. */
  if(errno!=ENOENT)return -8;
  if(out_path&&out_capacity<(size_t)n+1u)return -9;
  FILE *f=fopen(temp,"wb");
  if(!f)return -10;
  size_t bytes=fwrite(jpeg,1,length,f);
  int flush_ok=(fflush(f)==0);
  int close_ok=(fclose(f)==0);
  if(bytes!=length||!flush_ok||!close_ok) {
    remove(temp);
    return -11;
  }
  if(rename(temp,complete)!=0) {remove(temp);return -12;}
  if(out_path)memcpy(out_path,complete,(size_t)n+1u);
  return 0;
 }
 return -13;
}
