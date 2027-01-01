#!/usr/bin/env python3
"""
dev-server.py — Local development server for Happy New Year 2027
=================================================================
⚠️  DEVELOPMENT ONLY — DO NOT USE IN PRODUCTION ⚠️

This server uses Python's built-in http.server with minimal enhancements:
- Serves files from current directory
- Adds basic cache headers for static assets
- Handles SPA fallback (serves index.html for non-file routes)
- Enables gzip compression for .js/.css/.html (if client supports it)

For production deployment, use a proper static host:
  • Vercel:     `vercel deploy`
  • Netlify:    `netlify deploy --dir=. --prod`
  • Cloudflare Pages: connect your Git repo
  • GitHub Pages: enable in repo settings
  • Any CDN + S3/bucket

Usage:
  python dev-server.py [port]
  Default port: 8080
"""

import os
import sys
import gzip
import mimetypes
import shutil
from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

# Ensure correct MIME types
mimetypes.add_type('application/javascript', '.js')
mimetypes.add_type('text/css', '.css')
mimetypes.add_type('text/html', '.html')
mimetypes.add_type('application/wasm', '.wasm')
mimetypes.add_type('application/json', '.json')
mimetypes.add_type('image/svg+xml', '.svg')
mimetypes.add_type('image/webp', '.webp')
mimetypes.add_type('font/woff2', '.woff2')

ROOT = Path(__file__).parent.resolve()
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080

# Files that should be gzipped if client accepts
GZIP_EXTENSIONS = {'.js', '.css', '.html', '.svg', '.json', '.wasm', '.woff2'}
# Cache durations (seconds)
CACHE_HEADERS = {
    '.js': 'public, max-age=31536000, immutable',
    '.css': 'public, max-age=31536000, immutable',
    '.woff2': 'public, max-age=31536000, immutable',
    '.html': 'no-cache, must-revalidate',
    '.json': 'no-cache',
    'default': 'public, max-age=3600',
}

class DevHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        # CORS for local development
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        # Security headers
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'SAMEORIGIN')
        self.send_header('Referrer-Policy', 'strict-origin-when-cross-origin')
        super().end_headers()

    def guess_type(self, path):
        mimetype, encoding = mimetypes.guess_type(path)
        if mimetype:
            return mimetype
        # Fallback for module scripts
        if path.endswith('.js'):
            return 'application/javascript'
        return 'application/octet-stream'

    def do_GET(self):
        # Normalize path
        path = self.path.split('?')[0].split('#')[0]
        if path == '/':
            path = '/index.html'

        # Try to serve file
        file_path = ROOT / path.lstrip('/')
        if file_path.is_file():
            self.serve_file(file_path)
            return

        # SPA fallback: serve index.html for non-asset routes
        # (routes without file extension or known asset extensions)
        if not any(path.endswith(ext) for ext in ['.js', '.css', '.map', '.ico', '.png', '.jpg', '.svg', '.woff2', '.wasm', '.json']):
            index_path = ROOT / 'index.html'
            if index_path.is_file():
                self.serve_file(index_path)
                return

        # Not found
        self.send_error(404, 'File not found')

    def serve_file(self, file_path: Path):
        ext = file_path.suffix.lower()
        mimetype = self.guess_type(str(file_path))
        cache_control = CACHE_HEADERS.get(ext, CACHE_HEADERS['default'])

        # Check for gzip
        accept_encoding = self.headers.get('Accept-Encoding', '')
        use_gzip = 'gzip' in accept_encoding and ext in GZIP_EXTENSIONS

        try:
            if use_gzip:
                # Compress on the fly (for dev, okay; prod should pre-compress)
                self.send_response(200)
                self.send_header('Content-Type', mimetype)
                self.send_header('Content-Encoding', 'gzip')
                self.send_header('Cache-Control', cache_control)
                self.send_header('Vary', 'Accept-Encoding')
                fs = os.fstat(file_path.open('rb').fileno())
                self.send_header('Content-Length', '0')  # placeholder
                self.end_headers()

                # Stream gzipped content
                with file_path.open('rb') as f_in:
                    gz = gzip.GzipFile(fileobj=self.wfile, mode='wb', compresslevel=6)
                    shutil.copyfileobj(f_in, gz)
                    gz.close()
            else:
                # Standard serve
                self.send_response(200)
                self.send_header('Content-Type', mimetype)
                self.send_header('Cache-Control', cache_control)
                fs = file_path.stat()
                self.send_header('Content-Length', str(fs.st_size))
                self.send_header('Last-Modified', self.date_time_string(fs.st_mtime))
                self.end_headers()
                with file_path.open('rb') as f:
                    shutil.copyfileobj(f, self.wfile)
        except BrokenPipeError:
            pass  # Client disconnected
        except Exception as e:
            self.send_error(500, f'Internal server error: {e}')

    def log_message(self, format, *args):
        # Cleaner logs
        sys.stderr.write(f'{self.address_string()} - {format % args}\n')

def main():
    print(f'🎆 Happy New Year 2027 Dev Server')
    print(f'📁 Serving: {ROOT}')
    print(f'🌐 http://localhost:{PORT}')
    print(f'⚠️  DEVELOPMENT ONLY — Use Vercel/Netlify/CF Pages for production')
    print(f'🛑 Press Ctrl+C to stop\n')

    server = HTTPServer(('', PORT), DevHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n👋 Server stopped')
        server.server_close()

if __name__ == '__main__':
    main()