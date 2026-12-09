#ifndef ATLAS_CHARGER_H
#define ATLAS_CHARGER_H
#include <stdbool.h>
#include <stdint.h>
#define ATLAS_BQ25895_ADDR 0x6au
typedef bool (*atlas_charger_read_fn)(void *,uint8_t,uint8_t,uint8_t *);
typedef struct { uint8_t revision, vbus_status, charge_status, fault_latched, fault_current; bool valid, input_present, charging_configured, otg_configured; } atlas_charger_status_t;
/* Read-only diagnostic, not a charging policy. Reading fault register clears latched flags. */
bool atlas_charger_status(atlas_charger_read_fn read,void *ctx,atlas_charger_status_t *out);
#endif
