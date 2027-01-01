#!/usr/bin/env python3
"""Nomad Mesh Bridge 1.1.0 - makes USB LoRa base radios reachable over TCP.

1.1.0 adds MODE=auto: one bridge for up to two radios. It notices radios being plugged in,
asks each one which firmware it runs, and puts a Meshtastic radio on port 4403 and a MeshCore
radio on port 4404, whatever they are called and whichever USB socket they are in. Swapping,
unplugging or reflashing a radio needs nothing to be re-run. Port 4405 tells what it found
(one line of JSON, for Nomad Messages). MODE=single (the default) is 1.0.2 exactly.

Single mode: makes one USB LoRa base radio reachable on TCP port 4403.

Meshtastic and MeshCore radios speak the same stream over USB serial as over TCP, so this
just passes bytes both ways. Nomad Messages connects to the port as if the radio were on
Wi-Fi. Python standard library only.

One program per radio: a radio can only talk to one program at a time (MeshCore hands each
waiting message to whoever asks first). 1.0.2 keeps the program that is using the radio and
turns newcomers away with a one-line notice, instead of letting each new connection knock
the old one off. A program that has gone silent (ACTIVE seconds) can still be replaced.

Settings (environment), MODE=auto:
  MODE=auto  PORT_MT=4403  PORT_MC=4404  STATUS_PORT=4405
  IGNORE=usb-FTDI_...,ttyUSB3        devices never to open or probe (by-id/by-path name or ttyX)
  SERIAL_DIRS=/dev/serial/by-id,/dev/serial/by-path
  ACTIVE, TAKEOVER and ALLOW as below.

Settings (environment), MODE=single (the default):
  DEVICE=/dev/serial/by-id/usb-...   the radio, by its permanent name (reopened by name after
                                     a reset). Default /dev/meshradio (the --device form).
  DEVICE_FALLBACK=auto               one radio only: if DEVICE is missing but exactly one radio
                                     is in /dev/serial/by-id, use that one.
  PORT=4403  ACTIVE=330  TAKEOVER=keep|newest  GIVE_UP=0 (seconds; 0 = keep waiting)
  ALLOW=192.168.1.50,192.168.1.0/24  addresses besides this computer and its Docker apps.
                                     ALLOW=any lets everyone in.
"""
import glob, ipaddress, json, os, re, select, socket, sys, termios, time

VERSION = "1.1.0"
DOCKER_NETS = ["127.0.0.0/8", "172.16.0.0/12"]      # this computer and Docker's own networks
DEVICE = os.environ.get("DEVICE", "/dev/meshradio")
FALLBACK = os.environ.get("DEVICE_FALLBACK", "").strip().lower() == "auto"
BY_ID = os.environ.get("BY_ID_DIR", "/dev/serial/by-id")
PORT = int(os.environ.get("PORT", "4403"))
ACTIVE = int(os.environ.get("ACTIVE", "330"))      # seconds of silence before another program may take over
TAKEOVER = os.environ.get("TAKEOVER", "keep").strip().lower()
GIVE_UP = int(os.environ.get("GIVE_UP", "0"))       # seconds without the radio before exiting; 0 = never
HINT_AFTER = int(os.environ.get("HINT_AFTER", "30"))
BAUD = termios.B115200
NAMES = {"mt": "Meshtastic", "mc": "MeshCore"}


def log(*a):
    print(time.strftime("%Y-%m-%d %H:%M:%S"), *a, flush=True)


def ago(sec):
    sec = int(max(0, sec))
    if sec < 90:
        return "%d s" % sec
    if sec < 5400:
        return "%d min" % round(sec / 60)
    return "%.1f h" % (sec / 3600)


def allow_list():
    extra = [x.strip() for x in os.environ.get("ALLOW", "").replace(" ", ",").split(",") if x.strip()]
    if any(x.lower() in ("any", "all", "*") for x in extra):
        return None
    nets = []
    for x in DOCKER_NETS + extra:
        try:
            nets.append(ipaddress.ip_network(x, strict=False))
        except ValueError:
            log("ALLOW: '%s' is not an address, skipped" % x)
    return nets


def allowed(nets, addr):
    if nets is None:
        return True
    try:
        ip = ipaddress.ip_address(addr)
    except ValueError:
        return False
    if ip.version == 6 and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return any(ip in n for n in nets if n.version == ip.version)


def find_device():
    """The radio's path to open now, or None."""
    if os.path.exists(DEVICE):
        return DEVICE
    if FALLBACK:
        found = sorted(glob.glob(os.path.join(BY_ID, "*")))
        if len(found) == 1:
            return found[0]
    return None


def open_radio(path):
    fd = os.open(path, os.O_RDWR | os.O_NOCTTY | os.O_NONBLOCK)
    try:
        a = termios.tcgetattr(fd)
        a[0] = 0                                               # iflag: raw
        a[1] = 0                                               # oflag: raw
        a[2] = termios.CS8 | termios.CREAD | termios.CLOCAL    # 8N1, no modem control, keep DTR on close
        a[3] = 0                                               # lflag: raw
        a[4] = a[5] = BAUD
        a[6][termios.VMIN] = 0
        a[6][termios.VTIME] = 0
        termios.tcsetattr(fd, termios.TCSANOW, a)
        termios.tcflush(fd, termios.TCIOFLUSH)
    except termios.error:
        pass                                                   # not a serial port (tests): use as is
    return fd


def keepalive(sock):
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_KEEPALIVE, 1)
    for opt, val in (("TCP_KEEPIDLE", 60), ("TCP_KEEPINTVL", 10), ("TCP_KEEPCNT", 3)):
        if hasattr(socket, opt):
            sock.setsockopt(socket.IPPROTO_TCP, getattr(socket, opt), val)


MC_RADIO = re.compile(rb">(.)(.)", re.S)


def radio_kind(data):
    if b"\x94\xc3" in data:
        return "mt"
    for m in MC_RADIO.finditer(data):
        n = m.group(1)[0] | (m.group(2)[0] << 8)
        if 0 < n <= 300:
            return "mc"
    return None


def client_kind(data):
    if b"\x94\xc3" in data:
        return "mt"
    if data[:1] == b"<":
        return "mc"
    return None


class Client:
    def __init__(self, sock, addr):
        self.sock, self.addr = sock, "%s:%d" % (addr[0], addr[1])
        self.ip = addr[0]
        self.since = self.last = time.time()
        self.kind = None          # what the program speaks
        self.first_at = None      # when it first sent a frame
        self.answered = False     # the radio sent a frame of the same kind
        self.hinted = False


def main_single():
    log("Nomad Mesh Bridge %s: radio %s, TCP port %d" % (VERSION, DEVICE, PORT))
    if FALLBACK:
        log("if %s is missing, the only radio in %s is used" % (DEVICE, BY_ID))
    nets = allow_list()
    log("accepting connections from: %s" % ("everyone (ALLOW=any)" if nets is None else ", ".join(str(n) for n in nets)))
    log("one program at a time: %s" % ("the newest connection takes over (TAKEOVER=newest)" if TAKEOVER == "newest"
        else "the program using the radio keeps it; others are turned away until it has been silent %s" % ago(ACTIVE)))
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind(("0.0.0.0", PORT))
    srv.listen(4)
    radio = radio_path = None
    radio_seen = None             # what the radio speaks (logged once per open)
    client = None
    refused_at = {}
    missing_since = waiting_logged = None
    last_check = 0

    def drop(why):
        nonlocal client
        if client:
            log("disconnected %s after %s (%s)" % (client.addr, ago(time.time() - client.since), why))
            try:
                client.sock.close()
            except OSError:
                pass
            client = None

    def turn_away(sock, ip, port, text, why):
        try:
            sock.sendall(("NOMAD-MESH-BRIDGE BUSY: %s\n" % text).encode())
        except OSError:
            pass
        sock.close()
        if time.time() - refused_at.get(ip, 0) > 60:
            refused_at[ip] = time.time()
            log("refused %s:%d: %s" % (ip, port, why))

    def lose_radio(why):
        nonlocal radio, radio_path, missing_since
        log("radio lost (%s)" % why)
        try:
            os.close(radio)
        except OSError:
            pass
        radio = radio_path = None
        missing_since = time.time()
        drop("radio lost")

    while True:
        t = time.time()
        if radio is None:
            path = find_device()
            if path:
                try:
                    radio = open_radio(path)
                    radio_path = path
                    radio_seen = None
                    real = os.path.realpath(path)
                    log("radio %s: %s%s" % ("back" if missing_since else "open", path,
                        "" if real == path else " → " + os.path.basename(real)))
                    if path != DEVICE:
                        log("(%s is missing; using the only radio there is)" % DEVICE)
                    missing_since = waiting_logged = None
                except OSError as e:
                    path = None
                    err = e
            if radio is None:
                missing_since = missing_since or t
                if waiting_logged is None or t - waiting_logged >= 60:
                    waiting_logged = t
                    log("waiting for the radio %s (missing for %s)%s" % (
                        DEVICE, ago(t - missing_since),
                        "" if path or not os.path.exists(DEVICE) else " (%s)" % err))
                if GIVE_UP and t - missing_since > GIVE_UP:
                    log("radio not found for %ds; exiting so Docker can restart us" % GIVE_UP)
                    sys.exit(1)
        elif t - last_check >= 3:
            last_check = t
            if not os.path.exists(radio_path):
                lose_radio("%s is gone" % radio_path)
        rl = [srv] + ([radio] if radio is not None else []) + ([client.sock] if client else [])
        try:
            r, _, _ = select.select(rl, [], [], 1 if radio is not None else 2)
        except (OSError, ValueError):
            r = []
        now = time.time()

        if srv in r:
            new, addr = srv.accept()
            if not allowed(nets, addr[0]):
                if now - refused_at.get(addr[0], 0) > 60:
                    refused_at[addr[0]] = now
                    log("refused %s (not a Docker app; add it with ALLOW= if you trust it)" % addr[0])
                new.close()
            elif radio is None:
                turn_away(new, addr[0], addr[1], "the radio isn't connected to the NOMAD computer (waiting for %s)" % DEVICE,
                          "the radio isn't connected")
            elif client and TAKEOVER != "newest" and now - client.last < ACTIVE:
                turn_away(new, addr[0], addr[1],
                          "another program is using this radio (connected %s). One program per radio." % ago(now - client.since),
                          "another program is using the radio (%s, connected %s, last data %s ago)" % (
                              client.addr, ago(now - client.since), ago(now - client.last)))
            else:
                if client:
                    drop("replaced: %s" % ("a new connection (TAKEOVER=newest)" if TAKEOVER == "newest"
                                           else "silent for %s" % ago(now - client.last)))
                new.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
                keepalive(new)
                client = Client(new, addr)
                log("connected %s" % client.addr)

        if radio is not None and radio in r:
            try:
                data = os.read(radio, 4096)
                if not data:
                    raise OSError("the radio closed")
            except BlockingIOError:
                data = b""
            except OSError as e:
                lose_radio(e)
                continue
            if data:
                k = radio_kind(data)
                if k and radio_seen is None:
                    radio_seen = k
                    log("radio speaks %s" % NAMES[k])
                if client:
                    client.last = now
                    if k and k == client.kind:
                        client.answered = True
                    try:
                        client.sock.sendall(data)
                    except OSError as e:
                        drop("couldn't send to it: %s" % e)

        if client and client.sock in r:
            why = None
            try:
                data = client.sock.recv(4096)
                if not data:
                    why = "the program closed it"
            except OSError as e:
                data = b""
                why = "keep-alive failed" if getattr(e, "errno", None) == 110 else "connection error: %s" % e
            if why:
                drop(why)
                continue
            client.last = now
            if client.kind is None:
                k = client_kind(data)
                if k:
                    client.kind, client.first_at = k, now
                    log("%s speaks %s" % (client.addr, NAMES[k]))
                    if radio_seen and radio_seen != k:
                        log("the program speaks %s but this radio speaks %s: is it set up in the wrong box? "
                            "(see Nomad Messages ❓ Help › Radio troubleshooting)" % (NAMES[k], NAMES[radio_seen]))
                        client.hinted = True
            try:
                view = memoryview(data)
                while view:
                    try:
                        n = os.write(radio, view)
                        view = view[n:]
                    except BlockingIOError:
                        select.select([], [radio], [], 1)
            except OSError as e:
                log("radio write failed (%s)" % e)

        if client and client.kind and not client.answered and not client.hinted and now - client.first_at > HINT_AFTER:
            client.hinted = True
            other = NAMES["mc" if client.kind == "mt" else "mt"]
            log("the program is speaking %s but the radio hasn't answered in %d s: is this a %s radio? "
                "(see Nomad Messages ❓ Help › Radio troubleshooting)" % (NAMES[client.kind], HINT_AFTER, other))


# ------------------------------------------------------------------ MODE=auto (1.1.0)
MODE = os.environ.get("MODE", "single").strip().lower()
PORTS = {"mt": int(os.environ.get("PORT_MT", "4403")), "mc": int(os.environ.get("PORT_MC", "4404"))}
STATUS_PORT = int(os.environ.get("STATUS_PORT", "4405"))
SERIAL_DIRS = [d for d in os.environ.get("SERIAL_DIRS", "/dev/serial/by-id,/dev/serial/by-path").split(",") if d.strip()]
IGNORE = [x.strip() for x in os.environ.get("IGNORE", "").replace(" ", ",").split(",") if x.strip()]
PROBE_S = float(os.environ.get("PROBE_S", "3"))
SCAN_S = float(os.environ.get("SCAN_S", "3"))
PROBE_MC = b"<\x02\x00\x16\x03"                                   # MeshCore: DEVICE_QUERY (ver 3)
PROBE_MT = b"\x94\xc3\x00\x06\x18\xd5\xbb\xe2\x87\x04"           # Meshtastic: ToRadio.want_config_id
MC_REPLY = re.compile(rb">(.)(.)\x0d", re.S)                          # a MeshCore DEVICE_INFO frame


def scan_devices():
    """{realpath: nicest name} for the USB serial devices there now."""
    found = {}
    for d in SERIAL_DIRS:
        try:
            names = sorted(os.listdir(d))
        except OSError:
            continue
        for n in names:
            full = os.path.join(d, n)
            real = os.path.realpath(full)
            if os.path.exists(real) and real not in found:
                found[real] = full                         # by-id first (SERIAL_DIRS order)
    return found


def ignored(real, name):
    keys = {real, name, os.path.basename(real), os.path.basename(name)}
    return any(i in keys for i in IGNORE)


class Radio:
    def __init__(self, real, name, fd):
        self.real, self.name, self.fd = real, name, fd
        self.kind = None                                   # "mt" / "mc" once it answered
        self.state = "probing"                             # probing / ready / spare
        self.since = time.time()
        self.buf = b""

    def label(self):
        return "%s (%s)" % (os.path.basename(self.real), os.path.basename(self.name))


class Port:
    def __init__(self, kind, num):
        self.kind, self.num = kind, num
        self.srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.srv.bind(("0.0.0.0", num))
        self.srv.listen(4)
        self.radio = None
        self.client = None


def lock(fd):
    try:
        import fcntl
        fcntl.ioctl(fd, termios.TIOCEXCL)                  # nobody else can open it now
    except (OSError, ImportError, AttributeError):
        pass


def unlock_close(fd):
    try:
        import fcntl
        fcntl.ioctl(fd, termios.TIOCNXCL)                  # let others open it again
    except (OSError, ImportError, AttributeError):
        pass
    try:
        os.close(fd)
    except OSError:
        pass


def main_auto():
    log("Nomad Mesh Bridge %s (automatic): Meshtastic on port %d, MeshCore on port %d, what's found on port %d"
        % (VERSION, PORTS["mt"], PORTS["mc"], STATUS_PORT))
    nets = allow_list()
    log("accepting connections from: %s" % ("everyone (ALLOW=any)" if nets is None else ", ".join(str(n) for n in nets)))
    log("one program per radio: %s" % ("the newest connection takes over (TAKEOVER=newest)" if TAKEOVER == "newest"
        else "the program using a radio keeps it; others are turned away until it has been silent %s" % ago(ACTIVE)))
    if IGNORE:
        log("never touching: %s" % ", ".join(IGNORE))
    ports = {k: Port(k, n) for k, n in PORTS.items()}
    st = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    st.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    st.bind(("0.0.0.0", STATUS_PORT))
    st.listen(4)
    radios = {}                                            # realpath -> Radio (open)
    unknown = {}                                           # realpath -> name (didn't answer; left alone)
    refused_at = {}
    last_scan = 0
    logged_none = False

    def status():
        def one(k):
            p = ports[k]
            r = p.radio
            return {"port": p.num, "radio": (os.path.basename(r.real) if r else None),
                    "name": (os.path.basename(r.name) if r else None),
                    "since": int(r.since) if r else None,
                    "in_use": bool(p.client), "client_since": int(p.client.since) if p.client else None}
        return {"bridge": VERSION, "mode": "auto", "mt": one("mt"), "mc": one("mc"),
                "spare": [{"kind": r.kind, "radio": os.path.basename(r.real)} for r in radios.values() if r.state == "spare"],
                "probing": [os.path.basename(r.real) for r in radios.values() if r.state == "probing"],
                "unknown": sorted(os.path.basename(x) for x in unknown)}

    def drop(p, why):
        c = p.client
        if c:
            log("port %d: disconnected %s after %s (%s)" % (p.num, c.addr, ago(time.time() - c.since), why))
            try:
                c.sock.close()
            except OSError:
                pass
            p.client = None

    def turn_away(p, sock, addr, text, why):
        try:
            sock.sendall(("NOMAD-MESH-BRIDGE BUSY: %s\n" % text).encode())
        except OSError:
            pass
        sock.close()
        key = (addr[0], p.num)
        if time.time() - refused_at.get(key, 0) > 60:
            refused_at[key] = time.time()
            log("port %d: refused %s:%d: %s" % (p.num, addr[0], addr[1], why))

    def close_radio(r, why):
        log("%s radio lost: %s (%s)" % (NAMES.get(r.kind, "a"), r.label(), why))
        unlock_close(r.fd)
        radios.pop(r.real, None)
        for p in ports.values():
            if p.radio is r:
                p.radio = None
                drop(p, "radio lost")
                for s in radios.values():                  # a spare of the same firmware takes over
                    if s.state == "spare" and s.kind == p.kind:
                        assign(p, s)
                        break

    def assign(p, r):
        r.state = "ready"
        r.buf = b""
        p.radio = r
        log("%s radio on %s → port %d" % (NAMES[r.kind], r.label(), p.num))

    def identified(r, kind):
        r.kind = kind
        r.buf = b""
        p = ports[kind]
        if p.radio is None:
            assign(p, r)
        else:
            r.state = "spare"
            log("a second %s radio was found (%s); only one is used (%s). It is kept open, not used."
                % (NAMES[kind], r.label(), p.radio.label()))

    while True:
        now = time.time()
        # ---- radios plugged in, or gone
        if now - last_scan >= SCAN_S:
            last_scan = now
            there = scan_devices()
            for real in list(unknown):
                if real not in there:
                    del unknown[real]                      # unplugged: may be probed again next time
            for r in list(radios.values()):
                if r.real not in there:
                    close_radio(r, "unplugged")
            for real, name in there.items():
                if real in radios or real in unknown or ignored(real, name):
                    continue
                try:
                    fd = open_radio(real)
                except OSError as e:
                    unknown[real] = name
                    log("couldn't open %s (%s): %s; leaving it alone" % (os.path.basename(real), os.path.basename(name), e))
                    continue
                lock(fd)
                r = Radio(real, name, fd)
                radios[real] = r
                log("new USB device %s: asking which firmware it runs" % r.label())
                try:
                    os.write(fd, PROBE_MC)
                    os.write(fd, PROBE_MT)
                except OSError:
                    pass
            if not radios and not logged_none:
                logged_none = True
                log("no radio plugged in yet: plug one in any time")
            if radios:
                logged_none = False
        # ---- probes that ran out of time
        for r in list(radios.values()):
            if r.state == "probing" and now - r.since > PROBE_S:
                log("%s didn't answer as a Meshtastic or MeshCore radio; leaving it alone until it's replugged" % r.label())
                unlock_close(r.fd)
                radios.pop(r.real, None)
                unknown[r.real] = r.name
        # ---- wait for something
        rl = [st] + [p.srv for p in ports.values()] + [r.fd for r in radios.values()]
        for p in ports.values():
            if p.client:
                rl.append(p.client.sock)
        try:
            r_ok, _, _ = select.select(rl, [], [], 0.5)
        except (OSError, ValueError):
            r_ok = []
        now = time.time()

        if st in r_ok:                                     # port 4405: what was found
            s, addr = st.accept()
            if allowed(nets, addr[0]):
                try:
                    s.sendall(("NOMAD-MESH-BRIDGE STATUS: %s\n" % json.dumps(status())).encode())
                except OSError:
                    pass
            s.close()

        for p in ports.values():
            if p.srv in r_ok:
                new, addr = p.srv.accept()
                if not allowed(nets, addr[0]):
                    if now - refused_at.get(addr[0], 0) > 60:
                        refused_at[addr[0]] = now
                        log("port %d: refused %s (not a Docker app; add it with ALLOW= if you trust it)" % (p.num, addr[0]))
                    new.close()
                elif p.radio is None:
                    turn_away(p, new, addr, "no %s radio is plugged into the NOMAD computer (plug one in; nothing to re-run)"
                              % NAMES[p.kind], "no %s radio plugged in" % NAMES[p.kind])
                elif p.client and TAKEOVER != "newest" and now - p.client.last < ACTIVE:
                    turn_away(p, new, addr,
                              "another program is using this radio (connected %s). One program per radio." % ago(now - p.client.since),
                              "another program is using the radio (%s, connected %s, last data %s ago)" % (
                                  p.client.addr, ago(now - p.client.since), ago(now - p.client.last)))
                else:
                    if p.client:
                        drop(p, "replaced: %s" % ("a new connection (TAKEOVER=newest)" if TAKEOVER == "newest"
                                                  else "silent for %s" % ago(now - p.client.last)))
                    new.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
                    keepalive(new)
                    p.client = Client(new, addr)
                    p.radio.buf = b""
                    log("port %d: connected %s" % (p.num, p.client.addr))

        for r in list(radios.values()):
            if r.fd not in r_ok:
                continue
            try:
                data = os.read(r.fd, 4096)
                if not data:
                    raise OSError("the radio closed")
            except BlockingIOError:
                continue
            except OSError as e:
                close_radio(r, e)
                continue
            if r.state == "probing":
                r.buf = (r.buf + data)[-2048:]
                if MC_REPLY.search(r.buf):
                    identified(r, "mc")
                elif radio_kind(r.buf) == "mt":
                    identified(r, "mt")
                continue
            if r.state != "ready":
                continue                                   # a spare: read and drop
            p = ports[r.kind]
            if p.client:
                p.client.last = now
                try:
                    p.client.sock.sendall(data)
                except OSError as e:
                    drop(p, "couldn't send to it: %s" % e)
            # no client: leftovers (for example from the probe) are dropped

        for p in ports.values():
            c = p.client
            if not c or c.sock not in r_ok:
                continue
            why = None
            try:
                data = c.sock.recv(4096)
                if not data:
                    why = "the program closed it"
            except OSError as e:
                data = b""
                why = "keep-alive failed" if getattr(e, "errno", None) == 110 else "connection error: %s" % e
            if why:
                drop(p, why)
                continue
            c.last = now
            if c.kind is None:
                k = client_kind(data)
                if k:
                    c.kind = k
                    if k != p.kind:
                        log("port %d: %s speaks %s, but this is the %s port (%d is %s's)" % (
                            p.num, c.addr, NAMES[k], NAMES[p.kind], PORTS[k], NAMES[k]))
            if p.radio is None:
                continue
            try:
                view = memoryview(data)
                while view:
                    try:
                        n = os.write(p.radio.fd, view)
                        view = view[n:]
                    except BlockingIOError:
                        select.select([], [p.radio.fd], [], 1)
            except OSError as e:
                log("port %d: radio write failed (%s)" % (p.num, e))


def main():
    if MODE == "auto":
        main_auto()
    else:
        main_single()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
