#include "atlas_input.h"
#include <assert.h>
#include <stdio.h>
int main(void){
  atlas_state_t s;atlas_init(&s);
  assert(!s.menu_open && s.selection==ATLAS_CAMERA);
  assert(atlas_wheel_press(&s)==ATLAS_EVENT_MENU_OPENED);
  assert(atlas_wheel_step(&s,1)==ATLAS_EVENT_SELECTION_CHANGED && s.selection==ATLAS_MUSIC);
  assert(atlas_wheel_step(&s,1)==ATLAS_EVENT_SELECTION_CHANGED && s.selection==ATLAS_ALBUM);
  assert(atlas_wheel_step(&s,1)==ATLAS_EVENT_SELECTION_CHANGED && s.selection==ATLAS_TERRA);
  assert(atlas_wheel_step(&s,-1)==ATLAS_EVENT_SELECTION_CHANGED && s.selection==ATLAS_ALBUM);
  assert(atlas_select(&s)==ATLAS_EVENT_APP_LAUNCHED && s.active_app==ATLAS_ALBUM && !s.menu_open);
  assert(atlas_terra_button(&s,true)==ATLAS_EVENT_TERRA_START);
  assert(atlas_terra_button(&s,true)==ATLAS_EVENT_NONE);
  assert(atlas_terra_button(&s,false)==ATLAS_EVENT_TERRA_STOP);
  assert(atlas_shutter(&s,1000)==ATLAS_EVENT_SHUTTER);
  assert(atlas_shutter(&s,1200)==ATLAS_EVENT_HOME);
  assert(atlas_shutter(&s,2000)==ATLAS_EVENT_SHUTTER);
  assert(atlas_shutter(&s,2600)==ATLAS_EVENT_SHUTTER);
  assert(atlas_wheel_step(&s,0)==ATLAS_EVENT_NONE);
  assert(atlas_wheel_press(NULL)==ATLAS_EVENT_NONE);
  puts("Atlas input state machine: PASS");return 0;
}
