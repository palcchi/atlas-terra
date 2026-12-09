#include "atlas_charger.h"
bool atlas_charger_status(atlas_charger_read_fn read,void *ctx,atlas_charger_status_t *out) {
    if(!out)return false;
    *out=(atlas_charger_status_t){0};
    if(!read)return false;
    uint8_t id=0,cfg=0,status=0,latched=0,current=0;
    if(!read(ctx,ATLAS_BQ25895_ADDR,0x14,&id)||((id>>3)&7u)!=7u||
       !read(ctx,ATLAS_BQ25895_ADDR,0x03,&cfg)||
       !read(ctx,ATLAS_BQ25895_ADDR,0x0b,&status)||
       !read(ctx,ATLAS_BQ25895_ADDR,0x0c,&latched)||
       !read(ctx,ATLAS_BQ25895_ADDR,0x0c,&current))return false;
    out->revision=id&3u;out->vbus_status=(status>>5)&7u;
    out->charge_status=(status>>3)&3u;out->input_present=(status&4u)!=0;
    out->charging_configured=(cfg&0x10u)!=0;out->otg_configured=(cfg&0x20u)!=0;
    out->fault_latched=latched;out->fault_current=current;out->valid=true;
    return true;
}
