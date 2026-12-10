#!/usr/bin/env python3
"""Serve MAGUS Shadow locally with explicit UTF-8 for text resources."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


class UTF8Handler(SimpleHTTPRequestHandler):
    def guess_type(self, path):
        content_type = "text/markdown" if path.lower().endswith(".md") else super().guess_type(path)
        if content_type.startswith("text/") or content_type in {
            "application/javascript",
            "application/json",
            "application/xml",
            "image/svg+xml",
        }:
            return f"{content_type}; charset=utf-8"
        return content_type


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8001, help="Local port (default: 8001)")
    args = parser.parse_args()
    handler = partial(UTF8Handler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"MAGUS Shadow: http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
