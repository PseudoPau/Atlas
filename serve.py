#!/usr/bin/env python3
"""Atlas 本地预览服务。

与 `python -m http.server` 的区别：禁止浏览器缓存，改完代码刷新即可看到。
只用于本机预览，不参与打包或部署。

    python3 serve.py            # http://127.0.0.1:4173/
    python3 serve.py --port 5000
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):
        # Keep the log short: only errors and 404s are worth reading while reviewing.
        if args and str(args[1]) != "200":
            super().log_message(fmt, *args)


def main():
    parser = argparse.ArgumentParser(description="Serve Atlas with caching disabled.")
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--bind", default="127.0.0.1")
    args = parser.parse_args()
    server = ThreadingHTTPServer(
        (args.bind, args.port), partial(Handler, directory=str(ROOT))
    )
    print(f"Atlas → http://{args.bind}:{args.port}/ (no-cache)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
