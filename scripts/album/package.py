"""Package original PNGs using the same catalogue as the offline gallery."""
import argparse
import json
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile


def package(source, target, series, files, photos):
    # A guest can extract the viewer, album and prints to the same parent.
    # Limit the contents to the files listed here even in a working directory.
    images = [p for p in photos if p["group"] in series]
    if len(images) != sum(series.values()):
        raise ValueError(f"Unexpected image count in {target}")
    listing = ["Minas Tirith    /    The Seven Circles", ""]
    for group, count in series.items():
        members = [p for p in images if p["group"] == group]
        if len(members) != count:
            raise ValueError(f"Unexpected number of {group} images")
        first = members[0]
        listing.append(f"{group}    /    {first['width']} x {first['height']} px")
        for p in members:
            if not re.fullmatch(r"(Stills|Posters)/[a-z0-9-]+\.png", p["path"]):
                raise ValueError(f"Unexpected filename {p['path']}")
            path = source / p["path"]
            with path.open("rb") as stream:
                header = stream.read(24)
            if (header[:8] != b"\x89PNG\r\n\x1a\n" or
                    int.from_bytes(header[16:20], "big") != p["width"] or
                    int.from_bytes(header[20:24], "big") != p["height"]):
                raise ValueError(f"Wrong print dimensions in {path}")
            listing.append(f"  {p['title']:<42} {p['path']}")
        listing.append("")
    names = [*files, *(p["path"] for p in images)]
    if len(names) != len(set(names)):
        raise ValueError("Duplicate archive entry")
    with NamedTemporaryFile(dir=target.parent, suffix=".zip.tmp", delete=False) as tmp:
        temp = Path(tmp.name)
    try:
        with ZipFile(temp, "w") as archive:
            archive.writestr("Minas-Tirith/" + target.stem + ".txt", "\n".join(listing))
            for name in names:
                compression = ZIP_STORED if name.endswith(".png") else ZIP_DEFLATED
                archive.write(source / name, "Minas-Tirith/" + name, compress_type=compression)
        with ZipFile(temp) as archive:
            damaged = archive.testzip()
            if damaged or len(archive.namelist()) != len(names) + 1:
                raise OSError(f"Invalid archive {temp}, corrupt entry {damaged}")
        if temp.stat().st_size >= 2**31:
            raise ValueError("A release file must fit within 2 GiB")
        temp.replace(target)
    finally:
        temp.unlink(missing_ok=True)
    print(f"{target.name} · {len(images)} PNGs · {target.stat().st_size / 2**20:.1f} MiB verified")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("album", type=Path, help="directory containing Gallery.html")
    args = parser.parse_args()
    base = args.album
    gallery = (base / "Gallery.html").read_text(encoding="utf-8")
    index = re.search(r'<script id="index" type="application/json">([^<]+)</script>', gallery)
    if not index:
        raise ValueError("Missing gallery data")
    photos = json.loads(index[1])["photos"]
    if len(photos) != 61:
        raise ValueError("Incomplete catalogue")
    wide = {"Posters": 7, "Cinema": 14, "Wallpapers": 7}
    all_groups = dict(wide, City=8, Citadel=8, Countryside=8, Portraits=3)
    all_groups["Tall posters"] = 6
    notes = ["THIRD-PARTY-NOTICES.md", "public/fonts/CormorantGaramond-OFL.txt",
             "public/licenses/three.txt", "public/licenses/meshoptimizer.txt"]
    package(base, base / "Minas-Tirith-widescreen.zip", wide, notes, photos)
    package(base, base / "Minas-Tirith-album.zip", all_groups,
            ["Gallery.html", "START.txt", *notes], photos)


if __name__ == "__main__":
    main()
