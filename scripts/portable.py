"""Put the viewer, atlas and comparisons together and verify the archive."""
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
FILES = {
    'Minas-Tirith.html': DIST / 'Minas-Tirith.html',
    'Seven-Circles.html': DIST / 'Seven-Circles.html',
    'Great-Gate-to-Hallows.html': DIST / 'Great-Gate-to-Hallows.html',
    'START.txt': ROOT / 'docs/START.txt',
    'THIRD-PARTY-NOTICES.md': ROOT / 'THIRD-PARTY-NOTICES.md',
    'public/licenses/three.txt': ROOT / 'public/licenses/three.txt',
    'public/licenses/meshoptimizer.txt': ROOT / 'public/licenses/meshoptimizer.txt',
    'public/fonts/CormorantGaramond-OFL.txt': ROOT / 'public/fonts/CormorantGaramond-OFL.txt',
}


def main():
    for path in FILES.values():
        if not path.is_file():
            raise FileNotFoundError(f'Missing {path}. Run npm run standalone first.')
    package = DIST / 'Minas-Tirith-offline.zip'
    with NamedTemporaryFile(dir=DIST, suffix='.zip.tmp', delete=False) as stream:
        temporary = Path(stream.name)
    try:
        with ZipFile(temporary, 'w', ZIP_DEFLATED, compresslevel=3) as archive:
            for name, path in FILES.items():
                archive.write(path, 'Minas-Tirith/' + name)
        with ZipFile(temporary) as archive:
            damaged = archive.testzip()
            if damaged is not None:
                raise OSError(f'Failed CRC check on {damaged}')
        temporary.replace(package)
    finally:
        temporary.unlink(missing_ok=True)
    print(f'{package.name} · {package.stat().st_size / 2**20:.1f} MiB · {len(FILES)} files verified')


if __name__ == '__main__':
    main()
