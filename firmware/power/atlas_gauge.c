#include "atlas_gauge.h"
#include <stddef.h>
static bool word(atlas_gauge_read_fn read,void *ctx,uint8_t reg,uint16_t *out) {
    uint8_t b[2]={0,0};
    if (!read(ctx,ATLAS_GAUGE_ADDR,reg,b)) return false;
    *out=(uint16_t)(((uint16_t)b[0]<<8)|b[1]);
    return true;
}
bool atlas_gauge_sample(atlas_gauge_read_fn read,void *ctx,atlas_gauge_sample_t *out) {
    if (!out) return false;
    *out=(atlas_gauge_sample_t){0};
    if (!read) return false;
    uint16_t ver=0,vc=0,soc=0;
    if (!word(read,ctx,0x08,&ver)|| (ver&0xfff0u)!=0x0010u ||
        !word(read,ctx,0x02,&vc)||!word(read,ctx,0x04,&soc)) return false;
    /* Datasheet Table 2: full 16-bit VCELL word * 78.125 uV, SOC 1/256 percent. */
    uint32_t uv=((uint32_t)vc*625u+4u)/8u;
    if (uv<2500000u||uv>4500000u) return false;
    out->version=ver;out->microvolts=uv;
    out->soc_q8=soc>25600u?25600u:soc;
    out->valid=true;
    return true;
}
