#ifndef ATLAS_GAUGE_H
#define ATLAS_GAUGE_H
#include <stdbool.h>
#include <stdint.h>
#define ATLAS_GAUGE_ADDR 0x36u
typedef bool (*atlas_gauge_read_fn)(void *context,uint8_t address,uint8_t reg,uint8_t bytes[2]);
typedef struct { uint32_t microvolts; uint16_t soc_q8; uint16_t version; bool valid; } atlas_gauge_sample_t;
/* Read-only, no charging, reset or model writes. On error, invalidate sample. */
bool atlas_gauge_sample(atlas_gauge_read_fn read,void *context,atlas_gauge_sample_t *out);
#endif
