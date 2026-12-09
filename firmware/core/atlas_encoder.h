#ifndef ATLAS_ENCODER_H
#define ATLAS_ENCODER_H
#include <stdint.h>
/* Gray-code quadrature decoder for a wheel with FOUR electrical
   transitions per physical detent. Real encoder detent ratio must be measured. */
typedef struct {
 uint8_t previous_ab;
 int8_t accumulated;
 int8_t direction_sign;
} atlas_encoder_t;
void atlas_encoder_init(atlas_encoder_t *decoder,int a_level,int b_level,int invert);
int atlas_encoder_feed(atlas_encoder_t *decoder,int a_level,int b_level);
#endif
