"""Serve an isolated Pages path and deny all origin reads during offline checks."""
import threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from contextlib import contextmanager
class Origin(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        return str(self.server.root / Path(super().translate_path(path)).relative_to(Path.cwd()/'LifeCost'))
    def do_GET(self):
        if not self.path.startswith('/LifeCost/') or self.server.down:
            try:return self.send_error(503)
            except (BrokenPipeError,ConnectionResetError):return
        super().do_GET()
    def log_message(self,*args):pass
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
@contextmanager
def server():
    with ThreadingHTTPServer(('127.0.0.1',0),Origin) as s:
        s.root=Path('dist').resolve()
        s.down=False
        s.url=f'http://127.0.0.1:{s.server_port}/LifeCost/'
        threading.Thread(target=s.serve_forever,daemon=True).start()
        try:yield s
        finally:s.shutdown()
