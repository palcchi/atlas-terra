#include "atlas_power_key.h"
#include <assert.h>
#include <stdio.h>
int main(void) {
    atlas_power_key_t k={0};
    assert(atlas_power_key_update(&k,false,0)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,true,10)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,false,20)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,true,40)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,true,70)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,false,100)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,false,130)==ATLAS_POWER_SHORT);
    assert(atlas_power_key_update(&k,true,200)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,true,230)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,true,1730)==ATLAS_POWER_SHUTDOWN_REQUEST);
    assert(atlas_power_key_update(&k,true,1900)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,false,2000)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,false,2030)==ATLAS_POWER_NONE);
    k=(atlas_power_key_t){0};
    assert(atlas_power_key_update(&k,true,0)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,true,3000)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,false,4000)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,false,4030)==ATLAS_POWER_NONE);
    k=(atlas_power_key_t){0};
    assert(atlas_power_key_update(&k,false,UINT32_MAX-100)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,true,UINT32_MAX-50)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,true,UINT32_MAX-20)==ATLAS_POWER_NONE);
    assert(atlas_power_key_update(&k,true,1480)==ATLAS_POWER_SHUTDOWN_REQUEST);
    puts("Power key debounce, one-shot long press, stuck-at-start, timer wrap passed.");
}
