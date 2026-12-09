#include "atlas_gauge.h"
#include <assert.h>
#include <stdio.h>
#include <stddef.h>
typedef struct{uint16_t version,vcell,soc;uint8_t fail_reg;unsigned reads;} fixture;
static bool read_word(void *ctx,uint8_t addr,uint8_t reg,uint8_t b[2]){
    fixture *f=ctx;assert(addr==0x36u);f->reads++;
    if(reg==f->fail_reg)return false;
    uint16_t value=reg==8?f->version:reg==2?f->vcell:f->soc;
    assert(reg==8||reg==2||reg==4);
    b[0]=(uint8_t)(value>>8);b[1]=(uint8_t)value;return true;
}
int main(void){
    fixture f={0x0012,0xc800,0x3280,0xff,0};
    atlas_gauge_sample_t s={0};
    assert(atlas_gauge_sample(read_word,&f,&s)&&s.valid&&s.microvolts==4000000u&&s.soc_q8==12928u&&f.reads==3);
    f.soc=0xffff;assert(atlas_gauge_sample(read_word,&f,&s)&&s.soc_q8==25600);
    f.fail_reg=4;assert(!atlas_gauge_sample(read_word,&f,&s)&&!s.valid&&s.microvolts==0);
    f.fail_reg=0xff;f.version=0xffff;assert(!atlas_gauge_sample(read_word,&f,&s));
    f.version=0x0011;f.vcell=0;assert(!atlas_gauge_sample(read_word,&f,&s));
    assert(!atlas_gauge_sample(NULL,NULL,&s));assert(!atlas_gauge_sample(read_word,&f,NULL));
    puts("MAX17048 read-only conversion and failure handling passed");return 0;
}
