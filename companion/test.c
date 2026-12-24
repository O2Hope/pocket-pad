#include "pad_wire.h"
int simulate(const uint8_t *in,uint64_t ms,uint8_t *out,uint8_t *state){
    static PadReceiver rx;
    rx.epoch=1;
    memset(rx.key,1,32);
    if(pad_expire(&rx,ms))return -1;
    return pad_receive(&rx,in,ms,0x0004000000123456ULL,out,state);
}