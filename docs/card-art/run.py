import sys,importlib,os,traceback
from kit import *
mod=importlib.import_module(sys.argv[1]); mode=sys.argv[2]; keys=sys.argv[3:] or [k for k in mod.ORDER]
for k in keys:
    try:
        reset(sum(map(ord,k))); getattr(mod,k)(); shot(("d_" if mode=="d" else "f_")+mod.FAM+"."+k,14 if mode=="d" else 26,.5 if mode=="d" else .92)
    except Exception: print("FAIL",k); traceback.print_exc()
