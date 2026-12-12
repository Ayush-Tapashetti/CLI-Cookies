"""Drives real interactive shells in a pseudo-terminal and checks what the hook recorded."""
import json, os, pty, select, shutil, sys, tempfile, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def run(shell):
    tmp = tempfile.mkdtemp()
    home, bindir = f"{tmp}/pet", f"{tmp}/bin"
    os.mkdir(bindir)
    os.symlink(f"{ROOT}/dist/cli.js", f"{bindir}/termipet")
    with open(f"{bindir}/pytest", "w") as f:
        f.write('#!/bin/sh\nexit ${FAIL:-0}\n')
    os.chmod(f"{bindir}/pytest", 0o755)
    env = {"PATH": f"{bindir}:{os.environ['PATH']}", "HOME": tmp, "TERMIPET_HOME": home, "TERM": "xterm", "HISTCONTROL": "ignoredups"}
    pid, fd = pty.fork()
    if pid == 0:
        args = ["bash", "--norc", "--noprofile", "-i"] if shell == "bash" else ["zsh", "-f", "-i"]
        os.execvpe(shell, args, env)
    out = b""
    def send(line, wait=0.8):
        nonlocal out
        os.write(fd, (line + "\n").encode())
        end = time.time() + wait
        while time.time() < end:
            if select.select([fd], [], [], 0.05)[0]:
                try:
                    out += os.read(fd, 4096)
                except OSError:
                    return
    send("termipet hatch Iggy")
    send(f'eval "$(termipet init {shell})"')
    for line in ["pytest", "pytest", "FAIL=1 pytest", "nosuchcommand", "", "false", 'echo "code=$?"']:
        send(line)
    send("exit")
    os.waitpid(pid, 0)
    kinds = [json.loads(l)["kind"] for l in open(f"{home}/events.jsonl")]
    expected = ["test_passed", "test_passed", "test_failed", "syntax_error", "command_failed", "command_ok"]
    text = out.decode(errors="replace")
    ok = kinds[-6:] == expected and "code=1" in text and "Lv1" in text
    shutil.rmtree(tmp)
    print(("PASS" if ok else "FAIL"), shell, kinds)
    if not ok:
        print(text)
    return ok

sys.exit(0 if all([run("bash"), run("zsh")]) else 1)
