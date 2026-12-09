#ifndef ATLAS_INPUT_H
#define ATLAS_INPUT_H
#include <stdbool.h>
#include <stdint.h>
typedef enum { ATLAS_TERRA, ATLAS_CAMERA, ATLAS_MUSIC, ATLAS_ALBUM } atlas_app_t;
typedef enum { ATLAS_EVENT_NONE, ATLAS_EVENT_MENU_OPENED, ATLAS_EVENT_MENU_CLOSED,
  ATLAS_EVENT_SELECTION_CHANGED, ATLAS_EVENT_APP_LAUNCHED, ATLAS_EVENT_SHUTTER,
  ATLAS_EVENT_HOME, ATLAS_EVENT_TERRA_START, ATLAS_EVENT_TERRA_STOP } atlas_event_t;
typedef struct { bool menu_open; bool terra_held; atlas_app_t selection; atlas_app_t active_app;
  uint32_t last_shutter_ms; bool shutter_armed; } atlas_state_t;
void atlas_init(atlas_state_t *s);
atlas_event_t atlas_wheel_step(atlas_state_t *s, int direction);
atlas_event_t atlas_wheel_press(atlas_state_t *s);
atlas_event_t atlas_select(atlas_state_t *s);
atlas_event_t atlas_shutter(atlas_state_t *s, uint32_t now_ms);
atlas_event_t atlas_terra_button(atlas_state_t *s, bool pressed);
const char *atlas_app_name(atlas_app_t app);
#endif
