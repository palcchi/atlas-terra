#include "atlas_charger.h"
#include <assert.h>
#include <stddef.h>
#include <stdio.h>
typedef struct {uint8_t id,config,status,fault1,fault2,fail;unsigned faults,reads;} fixture;
static bool transfer(void *ctx,uint8_t addr,uint8_t reg,uint8_t *value){
    fixture *f=ctx;assert(addr==0x6a);f->reads++;
    if(reg==f->fail)return false;
    switch(reg){case 0x14:*value=f->id;break;case 3:*value=f->config;break;case 0xb:*value=f->status;break;case 0xc:*value=(f->faults++==0)?f->fault1:f->fault2;break;default:assert(0);return false;}return true;
}
int main(void){
    fixture f={0x39,0x10,0x34,0x80,0x00,0xff,0,0};
    atlas_charger_status_t s;
    assert(atlas_charger_status(transfer,&f,&s)&&s.valid&&s.revision==1&&s.vbus_status==1&&s.charge_status==2&&s.input_present&&s.charging_configured&&!s.otg_configured&&s.fault_latched==0x80&&s.fault_current==0&&f.reads==5);
    f.fail=0xb;assert(!atlas_charger_status(transfer,&f,&s)&&!s.valid);
    f.fail=0xff;f.id=0;assert(!atlas_charger_status(transfer,&f,&s));
    assert(!atlas_charger_status(NULL,NULL,&s));assert(!atlas_charger_status(transfer,&f,NULL));
    puts("BQ25895 read-only diagnostic tests passed");return 0;
}
