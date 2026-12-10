#define _POSIX_C_SOURCE 200809L
#include "atlas_photo.h"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

int main(void){
 char dir[]="/tmp/atlas-m8-photo-XXXXXX";
 assert(mkdtemp(dir)!=NULL);
 const unsigned char miniature[]={0xFF,0xD8,0xFF,0xE0,0x12,0x34,0xFF,0xD9};
 const unsigned char broken[]={0xFF,0xD8,0xFF,0xD9,0,0};
 char first[256],second[256];
 assert(atlas_photo_save(dir,miniature,sizeof(miniature),first,sizeof(first))==0);
 assert(strstr(first,"IMG00001.JPG")!=NULL);
 struct stat st;assert(stat(first,&st)==0&&st.st_size==(off_t)sizeof(miniature));
 assert(atlas_photo_save(dir,miniature,sizeof(miniature),second,sizeof(second))==0);
 assert(strstr(second,"IMG00002.JPG")!=NULL);
 assert(atlas_photo_save(dir,broken,sizeof(broken),NULL,0)==-2);
 assert(atlas_photo_save(dir,miniature,ATLAS_MAX_JPEG_BYTES+1u,NULL,0)==-1);
 char tiny[1];
 assert(atlas_photo_save(dir,miniature,sizeof(miniature),tiny,sizeof(tiny))==-9);
 assert(atlas_photo_save("/missing/atlas",miniature,sizeof(miniature),NULL,0)==-4);
 char stale[256], recovered[256];
 snprintf(stale,sizeof(stale),"%s/IMG00003.TMP",dir);
 FILE *partial=fopen(stale,"wb"); assert(partial);
 assert(fwrite("partial",1,7,partial)==7 && fclose(partial)==0);
 assert(atlas_photo_save(dir,miniature,sizeof(miniature),recovered,sizeof(recovered))==0);
 assert(strstr(recovered,"IMG00004.JPG")!=NULL);
 assert(stat(stale,&st)==0 && st.st_size==7);
 assert(unlink(first)==0 && unlink(second)==0 && unlink(stale)==0 && unlink(recovered)==0);
 assert(rmdir(dir)==0);
 puts("Atlas M8 image-file storage tests: PASS (marker/path/rename only)");
 return 0;
}
