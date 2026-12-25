#!/usr/bin/env python3
"""Nomad Mesh Bridge 1.0.1 - makes a USB Meshtastic radio reachable on TCP port 4403.

Meshtastic radios speak the same stream API over USB serial and over TCP, so this
just passes bytes both ways. Nomad Messages connects to port 4403 as if the radio
were on Wi-Fi. Python standard library only.

1.0.1: only Docker apps on this computer (Nomad Messages) may connect. Other computers on
the network are refused. ALLOW= adds addresses, for example ALLOW=192.168.1.50 or
ALLOW=192.168.1.0/24 (comma-separated). ALLOW=any lets everyone in, like 1.0.0.
"""
import ipaddress, os, select, socket, sys, termios, time

VERSION = "1.0.1"
DOCKER_NETS = ["127.0.0.0/8", "172.16.0.0/12"]      # this computer and Docker's own networks
DEVICE = os.environ.get("DEVICE", "/dev/meshradio")
PORT = int(os.environ.get("PORT", "4403"))
BAUD = termios.B115200
GIVE_UP = int(os.environ.get("GIVE_UP", "30"))   # seconds without the radio before exiting (Docker restarts us)


def log(*a):
    print(time.strftime("%Y-%m-%d %H:%M:%S"), *a, flush=True)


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


def open_radio():
    fd = os.open(DEVICE, os.O_RDWR | os.O_NOCTTY | os.O_NONBLOCK)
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
    return fd


def main():
    log("Nomad Mesh Bridge %s: radio %s, TCP port %d" % (VERSION, DEVICE, PORT))
    nets = allow_list()
    log("accepting connections from: %s" % ("everyone (ALLOW=any)" if nets is None else ", ".join(str(n) for n in nets)))
    refused_at = {}
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind(("0.0.0.0", PORT))
    srv.listen(2)
    radio, client, missing_since = None, None, None
    while True:
        if radio is None:
            try:
                radio = open_radio()
                missing_since = None
                log("radio open")
            except OSError as e:
                missing_since = missing_since or time.time()
                if time.time() - missing_since > GIVE_UP:
                    log("radio not found for %ds (%s); exiting so Docker can restart us" % (GIVE_UP, e))
                    sys.exit(1)
                time.sleep(2)
                continue
        rl = [srv, radio] + ([client] if client else [])
        try:
            r, _, _ = select.select(rl, [], [], 5)
        except (OSError, ValueError):
            r = []
        if srv in r:
            new, addr = srv.accept()
            if not allowed(nets, addr[0]):
                if time.time() - refused_at.get(addr[0], 0) > 60:
                    refused_at[addr[0]] = time.time()
                    log("refused %s (not a Docker app; add it with ALLOW= if you trust it)" % addr[0])
                new.close()
                continue
            new.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            if client:
                log("new connection from %s replaces the old one" % addr[0])
                client.close()
            else:
                log("connected: %s" % addr[0])
            client = new
        if radio in r:
            try:
                data = os.read(radio, 4096)
                if not data:
                    raise OSError("radio closed")
            except BlockingIOError:
                data = b""
            except OSError as e:
                log("radio lost (%s)" % e)
                os.close(radio)
                radio = None
                if client:
                    client.close()
                    client = None
                continue
            if data and client:
                try:
                    client.sendall(data)
                except OSError:
                    log("disconnected")
                    client.close()
                    client = None
        if client and client in r:
            try:
                data = client.recv(4096)
            except OSError:
                data = b""
            if not data:
                log("disconnected")
                client.close()
                client = None
                continue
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


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
