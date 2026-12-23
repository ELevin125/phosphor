"""Give the terminal keyboard focus (there is no window manager to do it)."""
import ctypes as C,time
X=C.CDLL('libX11.so.6'); X.XOpenDisplay.restype=C.c_void_p; d=C.c_void_p(X.XOpenDisplay(None)); X.XDefaultRootWindow.restype=C.c_ulong; root=X.XDefaultRootWindow(d)
class WA(C.Structure): _fields_=[('x',C.c_int),('y',C.c_int),('w',C.c_int),('h',C.c_int),('pad',C.c_byte*256)]
X.XQueryTree.argtypes=[C.c_void_p,C.c_ulong]+[C.c_void_p]*4; X.XSetInputFocus.argtypes=[C.c_void_p,C.c_ulong,C.c_int,C.c_ulong]; X.XGetWindowAttributes.argtypes=[C.c_void_p,C.c_ulong,C.c_void_p]
X.XSetErrorHandler(C.CFUNCTYPE(C.c_int,C.c_void_p,C.c_void_p)(lambda a,b:0))
for _ in range(300):
    r,p,n=C.c_ulong(),C.c_ulong(),C.c_uint(); ch=C.POINTER(C.c_ulong)(); X.XQueryTree(d,root,C.byref(r),C.byref(p),C.byref(ch),C.byref(n))
    for i in range(n.value):
        a=WA(); X.XGetWindowAttributes(d,ch[i],C.byref(a))
        if a.w>1200 and a.h>600: X.XSetInputFocus(d,ch[i],1,0); X.XSync(d,0); print('focused',a.w,a.h); raise SystemExit
    time.sleep(.05)
print('no window')
