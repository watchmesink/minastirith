"""Expose one dist build at / and /exhibits/minas-tirith/ on loopback only.

The standard-library server sends the .gz file verbatim, exercising the loader's
explicit decompression path. All staging links are temporary and cleaned on exit.
"""
import argparse,functools,tempfile
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path

parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8088);args=parser.parse_args()
dist=Path(__file__).resolve().parents[1]/'dist'
if not (dist/'index.html').exists():raise SystemExit('Run npm run build first.')
with tempfile.TemporaryDirectory(prefix='minas-tirith-static-') as temporary:
    staging=Path(temporary)
    for source in dist.iterdir():(staging/source.name).symlink_to(source,target_is_directory=source.is_dir())
    nested=staging/'exhibits';nested.mkdir();(nested/'minas-tirith').symlink_to(dist,target_is_directory=True)
    server=ThreadingHTTPServer(('127.0.0.1',args.port),functools.partial(SimpleHTTPRequestHandler,directory=temporary))
    print(f'Production: http://127.0.0.1:{args.port}/ and /exhibits/minas-tirith/',flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
