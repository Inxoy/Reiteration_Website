"""Smaller copies of the gallery photos, so the pages load faster.

Run from the website folder:   python tools/small-copies.py
(needs Python with Pillow:      python -m pip install pillow)

For every photo in a gallery (<figure class="ph"> … <img src="…">) on the pages below it
  1. makes copies 560 and 960 pixels wide in img/w560/ and img/w960/ (same folders and names as in img/),
     only if the photo is clearly wider than that, and only if the copy is missing or older than the photo,
  2. writes srcset="…" and sizes="…" into the <img> tag, so the browser picks the smallest copy that is still sharp.
src="…" stays the full photo: that is what the big view (click on a photo) shows.

Safe to run again and again: photos that are done are skipped, tags that are done are updated.
"""
import os, re, sys

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is missing: python -m pip install pillow")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["photography", "mariia-iii", "live", "rysum", "photosuite", "press", "hellfire"]
WIDTHS = [560, 960]
QUALITY = 80
FIG = re.compile(r'(<figure class="ph[^"]*"[^>]*>\s*)<img ([^>]*)>')


def is_gray(im):
    """black-and-white photo saved as colour? then it is stored as grey (a third smaller)"""
    if im.mode == "L":
        return True
    small = im.convert("RGB").resize((64, 64))
    b = small.tobytes()
    return all(max(b[i:i + 3]) - min(b[i:i + 3]) <= 6 for i in range(0, len(b), 3))


def copy(src, w):
    rel = os.path.relpath(src, os.path.join(ROOT, "img"))
    dst = os.path.join(ROOT, "img", f"w{w}", rel)
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
        return dst, False
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with Image.open(src) as im:
        gray = is_gray(im)
        h = round(im.height * w / im.width)
        out = im.convert("L" if gray else "RGB").resize((w, h), Image.LANCZOS)
        out.save(dst, "JPEG", quality=QUALITY, optimize=True, progressive=True)
    return dst, True


def attr(tag, name):
    m = re.search(r'\b' + name + r'="([^"]*)"', tag)
    return m.group(1) if m else None


def setattr_(tag, name, value):
    if attr(tag, name) is not None:
        return re.sub(r'\b' + name + r'="[^"]*"', f'{name}="{value}"', tag)
    return re.sub(r'\bsrc="', f'{name}="{value}" src="', tag, count=1) if name != "src" else tag


made = skipped = 0
for page in PAGES:
    path = os.path.join(ROOT, page, "index.html")
    html = open(path, encoding="utf-8", newline="").read()   # newline="": keep the file's line endings as they are

    def fix(m):
        global made, skipped
        tag = m.group(2)
        src = attr(tag, "src")
        if not src or not src.lower().endswith((".jpg", ".jpeg")):
            return m.group(0)
        file = os.path.normpath(os.path.join(ROOT, page, src))
        if not os.path.exists(file):
            print("  missing:", src)
            return m.group(0)
        with Image.open(file) as im:
            full_w = im.width
        parts = []
        for w in WIDTHS:
            if full_w >= w * 1.25:
                dst, new = copy(file, w)
                made += new
                skipped += not new
                parts.append(os.path.relpath(dst, os.path.join(ROOT, page)).replace(os.sep, "/") + f" {w}w")
        if not parts:
            return m.group(0)
        parts.append(f"{src} {full_w}w")
        tag = setattr_(tag, "srcset", ", ".join(parts))
        # first guess for the browser; site.js replaces it with the real width once the gallery is laid out
        tag = setattr_(tag, "sizes", "(max-width:700px) 50vw, 33vw")
        return m.group(1) + "<img " + tag + ">"

    new = FIG.sub(fix, html)
    if new != html:
        open(path, "w", encoding="utf-8", newline="").write(new)
        print("updated", page + "/index.html")

print(f"{made} copies made, {skipped} already there")
