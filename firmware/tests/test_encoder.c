#include "atlas_encoder.h"
#include <assert.h>
#include <stdio.h>
int main(void){
 atlas_encoder_t e;atlas_encoder_init(&e,0,0,0);
 assert(atlas_encoder_feed(&e,0,0)==0);
 assert(atlas_encoder_feed(&e,0,1)==0);
 assert(atlas_encoder_feed(&e,1,1)==0);
 assert(atlas_encoder_feed(&e,1,0)==0);
 assert(atlas_encoder_feed(&e,0,0)==1);
 /* Reversing phase emits one negative detent. */
 assert(atlas_encoder_feed(&e,1,0)==0);
 assert(atlas_encoder_feed(&e,1,1)==0);
 assert(atlas_encoder_feed(&e,0,1)==0);
 assert(atlas_encoder_feed(&e,0,0)==-1);
 /* Contact bounce returns to zero accumulation. */
 assert(atlas_encoder_feed(&e,0,1)==0);
 assert(atlas_encoder_feed(&e,0,0)==0);
 assert(atlas_encoder_feed(&e,0,1)==0);
 assert(atlas_encoder_feed(&e,1,1)==0);
 assert(atlas_encoder_feed(&e,1,0)==0);
 assert(atlas_encoder_feed(&e,0,0)==1);
 atlas_encoder_init(&e,0,0,1);
 assert(atlas_encoder_feed(&e,0,1)==0);
 assert(atlas_encoder_feed(&e,1,1)==0);
 assert(atlas_encoder_feed(&e,1,0)==0);
 assert(atlas_encoder_feed(&e,0,0)==-1);
 atlas_encoder_init(&e,0,0,0);
 assert(atlas_encoder_feed(&e,1,1)==0); /* illegal simultaneous transition */
 assert(atlas_encoder_feed(NULL,0,0)==0);
 puts("Atlas M7 quadrature wheel decoder: PASS");
 return 0;
}
