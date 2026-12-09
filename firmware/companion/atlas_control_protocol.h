#ifndef ATLAS_CONTROL_PROTOCOL_H
#define ATLAS_CONTROL_PROTOCOL_H
#include <stddef.h>
#include <stdint.h>
/* Transport neutral packet for a *future* 3.3 V I2C companion controller.
 * No slave TWI driver is included or claimed. Fixed 8-byte frame.
 */
#define ATLAS_CONTROL_FRAME_BYTES 8u
#define ATLAS_CONTROL_MAGIC 0xA7u
#define ATLAS_CONTROL_VERSION 1u
/* bit 0 wheel click, 1 up, 2 down, 3 left, 4 right,
 * 5 select, 6 shutter, 7 Terra, 8 power key (informational only)
 */
typedef struct {
 uint8_t sequence;
 int8_t wheel_delta;
 uint16_t buttons;
 uint8_t flags;
} atlas_control_frame_t;
uint8_t atlas_control_crc8(const uint8_t *bytes,size_t length);
int atlas_control_encode(uint8_t out[ATLAS_CONTROL_FRAME_BYTES],
                         const atlas_control_frame_t *frame);
int atlas_control_decode(const uint8_t in[ATLAS_CONTROL_FRAME_BYTES],
                         atlas_control_frame_t *frame);
#endif
