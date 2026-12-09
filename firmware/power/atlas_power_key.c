#include "atlas_power_key.h"
#define DEBOUNCE_MS 30u
#define LONG_MS 1500u
atlas_power_event_t atlas_power_key_update(atlas_power_key_t *k,bool pressed,uint32_t now) {
    if(!k)return ATLAS_POWER_NONE;
    if(!k->initialized) {
        *k=(atlas_power_key_t){.changed_ms=now,.raw=pressed,.stable=pressed,.initialized=true,.armed=!pressed};
        return ATLAS_POWER_NONE;
    }
    if(pressed!=k->raw){k->raw=pressed;k->changed_ms=now;}
    if(k->stable!=k->raw && (uint32_t)(now-k->changed_ms)>=DEBOUNCE_MS) {
        k->stable=k->raw;
        if(k->stable){k->pressed_ms=now;k->held_sent=false;}
        else {
            bool report=k->armed&&!k->held_sent;
            k->armed=true;
            return report?ATLAS_POWER_SHORT:ATLAS_POWER_NONE;
        }
    }
    if(k->stable&&k->raw&&k->armed&&!k->held_sent&&(uint32_t)(now-k->pressed_ms)>=LONG_MS) {
        k->held_sent=true;return ATLAS_POWER_SHUTDOWN_REQUEST;
    }
    return ATLAS_POWER_NONE;
}
