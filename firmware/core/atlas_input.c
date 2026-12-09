#include "atlas_input.h"
#include <stddef.h>
void atlas_init(atlas_state_t *s) { if(!s)return; *s=(atlas_state_t){ .selection=ATLAS_CAMERA,.active_app=ATLAS_CAMERA }; }
atlas_event_t atlas_wheel_step(atlas_state_t *s,int direction) {
  if(!s||!direction)return ATLAS_EVENT_NONE;
  if(!s->menu_open)s->menu_open=true;
  s->selection=(atlas_app_t)(((int)s->selection+(direction>0?1:3))%4);
  return ATLAS_EVENT_SELECTION_CHANGED;
}
atlas_event_t atlas_wheel_press(atlas_state_t *s){
  if(!s)return ATLAS_EVENT_NONE;
  s->menu_open=!s->menu_open;
  return s->menu_open?ATLAS_EVENT_MENU_OPENED:ATLAS_EVENT_MENU_CLOSED;
}
atlas_event_t atlas_select(atlas_state_t *s){
  if(!s||!s->menu_open)return ATLAS_EVENT_NONE;
  s->active_app=s->selection;s->menu_open=false;
  return ATLAS_EVENT_APP_LAUNCHED;
}
atlas_event_t atlas_shutter(atlas_state_t *s,uint32_t now_ms){
  if(!s)return ATLAS_EVENT_NONE;
  /* rollover-safe unsigned elapsed time; second shutter press within 450ms returns home. */
  bool is_double=s->shutter_armed && (uint32_t)(now_ms-s->last_shutter_ms)<=450u;
  s->last_shutter_ms=now_ms;s->shutter_armed=!is_double;
  if(is_double){s->menu_open=false;s->active_app=ATLAS_CAMERA;return ATLAS_EVENT_HOME;}
  return ATLAS_EVENT_SHUTTER;
}
atlas_event_t atlas_terra_button(atlas_state_t *s,bool pressed){
  if(!s||s->terra_held==pressed)return ATLAS_EVENT_NONE;
  s->terra_held=pressed;return pressed?ATLAS_EVENT_TERRA_START:ATLAS_EVENT_TERRA_STOP;
}
const char *atlas_app_name(atlas_app_t app){
  static const char *names[]={"Terra","Camera","Music","Album"};
  return (unsigned)app<4u?names[app]:"Unknown";
}
