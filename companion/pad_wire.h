// Pocket Pad companion protocol v1. Portable so the receiver also runs in host tests.
#pragma once
#include <stdint.h>
#include <string.h>
#include "monocypher.h"

typedef struct {
    uint8_t key[32], peer[16];
    uint64_t epoch, ticket, replies, highest, last, offered;
    int playing;
} PadReceiver;

static inline int pad_expire(PadReceiver *p, uint64_t ms) {
    if (!p->playing || ms - p->last < 250) return 0;
    p->playing = 0;
    p->ticket = 0;
    return 1;
}

// Caller expires the previous lease before each packet. All targets are little endian.
// Return 0 for dropped packets, 1 for a challenge response and 2 for game input.
static inline int pad_receive(PadReceiver *p, const uint8_t in[80], uint64_t ms,
                              uint64_t title, uint8_t out[80], uint8_t state[20]) {
    uint8_t body[40];
    if ((in[0] != 1 && in[0] != 3) || !p->epoch) return 0;
    if (crypto_aead_unlock(body, in+64, p->key, in, NULL, 0, in+24, 40)) return 0;
    uint64_t seq;
    memcpy(&seq, in+16, 8);
    if (in[0] == 1) {
        if (p->playing) return 0;
        memcpy(p->peer, in+1, 15);
        p->ticket = p->replies + 1;
        p->highest = seq;
        p->offered = ms;
    } else {
        if (!p->ticket || (!p->playing && ms-p->offered > 1000) ||
            memcmp(p->peer,in+1,15) || seq <= p->highest ||
            memcmp(body,&p->epoch,8) || memcmp(body+8,&p->ticket,8)) return 0;
        p->highest = seq;
        p->playing = 1;
        p->last = ms;
        memcpy(state, body+16, 16);
        memset(state+16,0,4); // Never forward system actions.
    }
    memset(out,0,24);
    out[0] = in[0]+1;
    ++p->replies;
    memcpy(out+8,&p->epoch,8);
    memcpy(out+16,&p->replies,8);
    memcpy(body,in,24);
    memcpy(body+24,&p->ticket,8);
    memcpy(body+32,&title,8);
    crypto_aead_lock(out+24,out+64,p->key,out,NULL,0,body,40);
    return in[0]==1 ? 1 : 2;
}