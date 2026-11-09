"""Open the HW3 host shell with Windows OpenSSH path quoting; arguments run as one remote command."""
import os
from pathlib import Path
import runpy
import shutil
import sys

remote_command = ' '.join(sys.argv[1:])
command = ['gcloud', 'beta', 'run', 'instances', 'ssh', 'job-assistant', '--project=csci-599-hw3', '--region=us-west1', '--quiet']
if os.name != 'nt':
    os.execvp('gcloud', command)

binary = shutil.which('gcloud')
if not binary:
    raise SystemExit('gcloud is required')
sdk = Path(binary).resolve().parent.parent
if not (sdk / 'lib/gcloud.py').is_file():
    raise SystemExit('Cannot locate the installed Google Cloud SDK')
sys.path[:0] = [str(sdk / 'lib'), str(sdk / 'lib/third_party')]
from googlecloudsdk.command_lib.util.ssh import ssh

original_build = ssh.SSHCommand.Build
def quoted_build(self, env=None):
    result = []
    for argument in original_build(self, env):
        for prefix in ['-o CertificateFile=', 'CertificateFile=', 'UserKnownHostsFile=']:
            if argument.startswith(prefix):
                field = prefix.replace('-o ', '-o')
                argument = field + '"' + Path(argument[len(prefix):]).as_posix() + '"'
                break
        result.append(argument)
    if remote_command:
        result = ['-tt' if argument == '-t' else argument for argument in result] + [remote_command]
    return result

original_escape = ssh._EscapeProxyCommandArg
def windows_proxy_argument(value, env):
    # Windows OpenSSH launches the proxy with CreateProcess, without a Bash shell.
    if env.is_windows and env.suite is ssh.Suite.OPENSSH:
        return ssh._EscapeWindowsArgvElement(value).replace('%', '%%')
    return original_escape(value, env)

ssh.SSHCommand.Build = quoted_build
ssh._EscapeProxyCommandArg = windows_proxy_argument
sys.argv = command
runpy.run_path(str(sdk / 'lib/gcloud.py'), run_name='__main__')
