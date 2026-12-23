"""A real interactive bash in a pty; this only presses the keys, at a human pace. typist.py plan.json log"""
import os,pty,sys,time,select,random,json,fcntl,termios
random.seed(4); plan=json.load(open(sys.argv[1])); log=open(sys.argv[2],'w')
pid,fd=pty.fork()
if pid==0: os.execvpe('bash',['bash','--norc','--noprofile','-i'],dict(os.environ,PATH=os.path.join(os.path.dirname(os.path.abspath(__file__)),'bin')+':'+os.environ['PATH'],PS1='\\[\\e[1;32m\\]~/exe\\[\\e[0m\\] $ ',BASH_SILENCE_DEPRECATION_WARNING='1'))
fcntl.ioctl(fd,termios.TIOCSWINSZ,fcntl.ioctl(1,termios.TIOCGWINSZ,b'0'*8))
def pump(d):
    e=time.time()+d
    while (r:=e-time.time())>0:
        if select.select([fd],[],[],r)[0]:
            try: os.write(1,os.read(fd,4096))
            except OSError: return
pump(1.0)
for step in plan:
    log.write(f"{time.time():.3f} type {step['cmd']}\n"); log.flush()
    for ch in step['cmd']: os.write(fd,ch.encode()); pump(random.uniform(.045,.12))
    pump(.25); os.write(fd,b'\n'); log.write(f"{time.time():.3f} enter\n"); log.flush(); pump(step['wait'])
log.write(f"{time.time():.3f} end\n"); log.flush()
time.sleep(8)  # keep the window open until the recorder stops
