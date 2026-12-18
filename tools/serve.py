import http.server

PORT = 8000


class FreshFilesHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


http.server.test(HandlerClass=FreshFilesHandler, port=PORT)
