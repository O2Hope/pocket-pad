// Experimental Pocket Pad integration for the v13.5 Rosalina input thread only.
#include "pad_wire.h"
#include "ifile.h"
#include "pmdbgext.h"
#include "menus/miscellaneous.h"
static PadReceiver paired;

// Reserve a fresh server epoch before responding. Do not restore or clone a key file.
static bool reserve_epoch(void) {
    IFile file = {0};
    u64 count = 0;
    u8 raw[40];
    if (R_FAILED(IFile_Open(&file, ARCHIVE_SDMC, fsMakePath(PATH_EMPTY,""),
                            fsMakePath(PATH_ASCII,"/luma/pocketpad.bin"),FS_OPEN_READ|FS_OPEN_WRITE)))
        return false;
    bool ok = R_SUCCEEDED(IFile_Read(&file,&count,raw,sizeof raw)) && count == sizeof raw;
    if (ok) {
        memset(&paired,0,sizeof paired);
        memcpy(paired.key,raw,32);
        memcpy(&paired.epoch,raw+32,8);
        ++paired.epoch;
        file.pos = 32;
        ok = paired.epoch && R_SUCCEEDED(IFile_Write(&file,&count,&paired.epoch,8,FS_WRITE_FLUSH))
             && count == 8 && R_SUCCEEDED(IFile_Flush(&file));
    }
    crypto_wipe(raw,sizeof raw);
    return R_SUCCEEDED(IFile_Close(&file)) && ok;
}
static void neutralize(u32 *hid, u32 *ir) {
    hid[0]=0xfff; hid[1]=0x2000000; hid[2]=0x7ff7ff; ir[0]=0x80800081;
}

void pocketAutoStart(void) {
    static unsigned attempts;
    if (attempts>=40 || inputRedirectionEnabled) { attempts=40; return; }
    ++attempts;
    bool ready=false;
    if (R_FAILED(srvIsServiceRegistered(&ready,"soc:U")) || !ready || !Wifi__IsConnected()) return;
    s64 dummy;
    if (svcGetSystemInfo(&dummy,0x10001,0)==0 &&
        (R_FAILED(srvIsServiceRegistered(&ready,"ir:rst")) || !ready)) return;
    attempts=40;
    // Presence of the locally provisioned file is the opt-in.
    IFile file={0};
    if(R_FAILED(IFile_Open(&file,ARCHIVE_SDMC,fsMakePath(PATH_EMPTY,""),
            fsMakePath(PATH_ASCII,"/luma/pocketpad.bin"),FS_OPEN_READ))) return;
    IFile_Close(&file);
    if(R_FAILED(svcCreateEvent(&inputRedirectionThreadStartedEvent, RESET_STICKY))) return;
    if(R_FAILED(InputRedirection_DoOrUndoPatches())) {
        svcCloseHandle(inputRedirectionThreadStartedEvent);
        return;
    }
    inputRedirectionCreateThread();
    Result res=svcWaitSynchronization(inputRedirectionThreadStartedEvent, 10000000000LL);
    if(res==0 && inputRedirectionStartResult==0) {
        miscellaneousMenu.items[2].title="Stop Pocket Pad";
    } else if(res==0) {
        svcCloseHandle(inputRedirectionThreadStartedEvent);
        InputRedirection_DoOrUndoPatches();
    }
}