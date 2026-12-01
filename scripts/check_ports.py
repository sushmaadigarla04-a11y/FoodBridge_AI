import socket

for port in [27017, 5000, 3000]:
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(1.0)
    res = s.connect_ex(('127.0.0.1', port))
    s.close()
    status = "OPEN" if res == 0 else "CLOSED"
    print(f"Port {port}: {status}")
