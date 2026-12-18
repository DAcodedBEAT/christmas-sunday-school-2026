import http.server
import sys

DEFAULT_PORT = 8000
CONNECTION_BACKLOG = 256
ONLY_THIS_COMPUTER = "127.0.0.1"


class FreshFilesHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class PatientServer(http.server.ThreadingHTTPServer):
    request_queue_size = CONNECTION_BACKLOG


def chosen_port():
    return int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PORT


http.server.test(
    HandlerClass=FreshFilesHandler,
    ServerClass=PatientServer,
    port=chosen_port(),
    bind=ONLY_THIS_COMPUTER,
)
