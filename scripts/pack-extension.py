import os
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
dist_dir = root / "dist"
out_zip = root / "public" / "chesshv3-edge-extension.zip"

if not dist_dir.exists():
    raise SystemExit("dist/ directory does not exist. Run `npm run build` first.")

out_zip.parent.mkdir(parents=True, exist_ok=True)

with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
    for path in sorted(dist_dir.rglob("*")):
        if path.is_dir():
            continue
        if path.name == "chesshv3-edge-extension.zip":
            continue
        rel = path.relative_to(dist_dir)
        zf.write(path, rel.as_posix())

size_mb = os.path.getsize(out_zip) / (1024 * 1024)
print(f"[pack-extension] Created {out_zip} ({size_mb:.2f} MB)")
