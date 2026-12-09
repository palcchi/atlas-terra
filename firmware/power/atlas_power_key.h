#ifndef ATLAS_POWER_KEY_H
#define ATLAS_POWER_KEY_H
#include <stdint.h>
#include <stdbool.h>
typedef enum { ATLAS_POWER_NONE=0, ATLAS_POWER_SHORT, ATLAS_POWER_SHUTDOWN_REQUEST } atlas_power_event_t;
typedef struct { uint32_t changed_ms, pressed_ms; bool raw, stable, held_sent, initialized, armed; } atlas_power_key_t;
/* Call periodically with monotonic uint32_t milliseconds. Shutdown is only an
 * intent: storage/media tasks must acknowledge safe quiescence before rail-off.
 * No rail control or wake from a fully unpowered device. */
atlas_power_event_t atlas_power_key_update(atlas_power_key_t *key,bool pressed,uint32_t now_ms);
#endif
