"""Prepare a clean checkout of Luma3DS for an experimental external module build."""
from pathlib import Path
import subprocess, sys, shutil

root = Path(sys.argv[1]).resolve()
here = Path(__file__).resolve().parent
def git(*args):
    return subprocess.check_output(['git','-C',str(root),*args],text=True).strip()
if git('rev-parse','HEAD') != 'a50bf165f04f91c1bcf8a9384f773d4855cf50e1' or git('status','--porcelain'):
    sys.exit('Use a fresh Luma3DS v13.5 checkout.')
folder=root/'sysmodules'/'rosalina'
src=folder/'source'/'input_redirection.c'
text=src.read_text()
text=text.replace('bool inputRedirectionEnabled = false;', '#include "integration.h"\nbool inputRedirectionEnabled = false;')
text=text.replace('    res = miniSocInit();','''    if (!reserve_epoch()) {
        inputRedirectionStartResult=-1;
        svcSignalEvent(inputRedirectionThreadStartedEvent);
        return;
    }
    res = miniSocInit();''')
text=text.replace('htons(4950)','htons(4951)').replace('saddr.sin_addr.s_addr = socGethostid();','saddr.sin_addr.s_addr = INADDR_ANY;')
text=text[:text.index('    char buf[20];')]+(here/'loop.inc').read_text()+text[text.index('    inputRedirectionEnabled = false;'):]
src.write_text(text)
menu=folder/'source'/'menu.c'
text=menu.read_text().replace('        Cheat_ApplyCheats();','''        // Pocket Pad modified Rosalina. Wait for network services on the menu thread.
        extern void pocketAutoStart(void);
        static unsigned ticks;
        if(++ticks%20==0) pocketAutoStart();
        Cheat_ApplyCheats();''')
menu.write_text(text)
for name in ['integration.h','pad_wire.h','vendor/monocypher.h','vendor/monocypher.c']:
    shutil.copyfile(here/name,folder/'source'/Path(name).name)
print('Prepared modified Pocket Pad receiver. Build with make -C sysmodules in the checkout.')
