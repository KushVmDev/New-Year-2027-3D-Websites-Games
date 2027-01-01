#!/usr/bin/env python3
"""
serve.py — Minimal Python HTTP server for local testing.
Serves index.html, styles.css, and app.js with appropriate MIME types.
"""

import http.server
import socketserver
import webbrowser
import sys

PORT = 8000

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.html': 'text/html',
        '.json': 'application/json',
    }

def run_server():
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), CustomHandler) as httpd:
            url = f"http://localhost:{PORT}"
            print("=" * 60)
            print(f" Happy New Year 2027 3D Experience running at:")
            print(f" ==> {url}")
            print("=" * 60)
            print("Press Ctrl+C to stop the server.")
            
            # Automatically launch browser
            try:
                webbrowser.open(url)
            except Exception:
                pass
            
            httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped gracefully.")
        sys.exit(0)
    except OSError as err:
        print(f"Error starting server on port {PORT}: {err}")
        print("Tip: Ensure the port is not in use or change PORT in serve.py")
        sys.exit(1)

if __name__ == "__main__":
    run_server()