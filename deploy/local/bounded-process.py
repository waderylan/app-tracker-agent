"""Run one local helper with a deadline and terminate its process tree on timeout."""
import json
import os
import signal
import subprocess
import sys

request = json.load(sys.stdin)
options = {"stdin": subprocess.DEVNULL, "stdout": subprocess.PIPE, "stderr": subprocess.PIPE}
if os.name == 'nt':
    options['creationflags'] = subprocess.CREATE_NO_WINDOW | subprocess.CREATE_NEW_PROCESS_GROUP
else:
    options['start_new_session'] = True
environment=os.environ.copy()
for key in ['PYTHONHOME','PYTHONPATH']:
    environment.pop(key,None)
child = subprocess.Popen(request['argv'], env=environment, **options)
timed_out = False
try:
    out, err = child.communicate(timeout=request['timeout_ms'] / 1000)
except subprocess.TimeoutExpired:
    timed_out = True
    if os.name == 'nt':
        subprocess.run(['taskkill', '/PID', str(child.pid), '/T', '/F'], stdout=subprocess.DEVNULL,
                       stderr=subprocess.DEVNULL, timeout=3, creationflags=subprocess.CREATE_NO_WINDOW)
    else:
        os.killpg(child.pid, signal.SIGKILL)
    child.kill()
    out, err = child.communicate(timeout=3)
json.dump({'status': child.returncode, 'timed_out': timed_out,
           'stdout': out.decode('utf-8', errors='replace'), 'stderr': err.decode('utf-8', errors='replace')}, sys.stdout)
