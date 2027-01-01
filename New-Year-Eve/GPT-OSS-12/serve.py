#!/usr/bin/env python3
import http.server
import socketserver
import pathlib

PORT = 8000
# Serve from the directory where this script resides
web_dir = pathlib.Path(__file__).parent.resolve()
handler = http.server.SimpleHTTPRequestHandler
handler.directory = str(web_dir)

with socketserver.TCPServer(("", PORT), handler) as httpd:
    print(f"Serving at http://localhost:{PORT}")
    httpd.serve_forever()
