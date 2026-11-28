"""Produce lighter portraits from original files, never overwrite originals.
Safe to run repeatedly: validate and reuse existing WebP portraits.
"""
import re
import shutil
import subprocess
from pathlib import Path

root=Path(__file__).resolve().parents[1]
source=root/"src/data/candidates.js"
text=source.read_text(encoding="utf-8")
pattern=r'(/images/[^"\n]+?)(?:\.jpg\?v=2027|\.webp\?v=2027-optimized)"'
paths=re.findall(pattern,text)
if len(paths)!=31 or len(set(paths))!=31:
    raise SystemExit("Expected exactly 31 unique candidate portrait references")
converter=shutil.which("magick") or shutil.which("convert")
before=after=generated=0
for path in paths:
    original=root/"public"/(path.lstrip("/")+".jpg")
    target=original.with_suffix(".webp")
    if not original.is_file():
        raise SystemExit("Original portrait missing: "+original.name)
    # A previously committed portrait is reused only if it has a WebP header
    # and is smaller than its original. If absent or invalid, regenerate it.
    valid=False
    if target.is_file():
        with target.open("rb") as fp:
            header=fp.read(12)
        valid=header[:4]==b"RIFF" and header[8:12]==b"WEBP" and 12<target.stat().st_size<original.stat().st_size
    if not valid:
        if not converter:
            raise SystemExit("ImageMagick unavailable for "+original.name)
        temp=target.with_name(target.stem+".tmp.webp")
        subprocess.run([converter,str(original),"-auto-orient","-resize","720x960>","-strip","-quality","82",str(temp)],check=True)
        if temp.stat().st_size<=12 or temp.stat().st_size>=original.stat().st_size:
            temp.unlink(missing_ok=True)
            raise SystemExit("Compression ineffective: "+original.name)
        temp.replace(target)
        generated+=1
    before+=original.stat().st_size
    after+=target.stat().st_size
updated=re.sub(pattern,r'\1.webp?v=2027-optimized"',text)
if updated!=text:
    source.write_text(updated,encoding="utf-8")
print(f"PORTRAITS_BYTES original={before} compressed={after} saved={before-after} generated={generated}")
