    uint8_t buf[81], ack[80], state[20];
    uint64_t lastTitle = 0, title = 0;
    neutralize(hidDataPhys,irDataPhys);
    while(inputRedirectionEnabled && !preTerminationRequested) {
        struct pollfd pfd = {.fd=sock,.events=POLLIN};
        if(Sleep__Status()) {
            neutralize(hidDataPhys,irDataPhys);
            paired.ticket=0;
            paired.playing=0;
            svcSleepThread(50000000LL);
            continue;
        }
        int result=socPoll(&pfd,1,10);
        uint64_t ms=svcGetSystemTick()/(SYSCLOCK_ARM11/1000);
        if(pad_expire(&paired,ms)) neutralize(hidDataPhys,irDataPhys);
        if(result < -10000) break;
        if(result<=0 || !(pfd.revents&POLLIN)) continue;
        struct sockaddr_in peer={0};
        socklen_t len=sizeof peer;
        int n=socRecvfrom(sock,buf,sizeof buf,0,(struct sockaddr*)&peer,&len);
        if(n!=80) continue;
        if(paired.playing && ms-lastTitle>750) {
            FS_ProgramInfo info;
            u32 pid,flags;
            title=R_SUCCEEDED(PMDBG_GetCurrentAppInfo(&info,&pid,&flags)) ? info.programId : 0;
            lastTitle=ms;
        }
        int kind=pad_receive(&paired,buf,ms,title,ack,state);
        if(!kind) continue;
        if(kind==2) {
            memcpy(hidDataPhys,state,12);
            memcpy(irDataPhys,state+12,4);
        }
        socSendto(sock,ack,sizeof ack,0,(struct sockaddr*)&peer,len);
    }
    neutralize(hidDataPhys,irDataPhys);
    crypto_wipe(&paired,sizeof paired);
