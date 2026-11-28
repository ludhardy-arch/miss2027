"""Produce lighter portraits from original files, never overwrite originals."""
import re
import shutil
import subprocess
from pathlib import Path

root=Path(__file__).resolve().parents[1]
source=root/"src/data/candidates.js"
text=source.read_text(encoding="utf-8")
pattern=r'(/images/[^"\n]+)\.jpg\?v=2027'
paths=re.findall(pattern,text)
if len(paths)!=31 or len(set(paths))!=31:
    raise SystemExit("Expected exactly 31 unique original portraits")
converter=shutil.which("magick") or shutil.which("convert")
if not converter:
    raise SystemExit("ImageMagick unavailable")
before=after=0
for path in paths:
    original=root/"public"/(path.lstrip("/")+".jpg")
    target=original.with_suffix(".webp")
    subprocess.run([converter,str(original),"-auto-orient","-resize","720x960>","-strip","-quality","82",str(target)],check=True)
    if target.stat().st_size<=0 or target.stat().st_size>=original.stat().st_size:
        raise SystemExit("Compression ineffective: "+original.name)
    before+=original.stat().st_size
    after+=target.stat().st_size
source.write_text(re.sub(pattern,r'\1.webp?v=2027-optimized',text),encoding="utf-8")
print(f"PORTRAITS_BYTES original={before} compressed={after} saved={before-after}")
