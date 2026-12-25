"""Run before every publish: python3 tools/stamp.py
Browsers keep styles and scripts for 10 minutes. This adds a version to each link (site.css?v=1a2b3c4d)
that changes when the file does, so nobody sees a new page with old styles."""
import hashlib, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
link = re.compile(r'((?:href|src)=")([^"?#:]+\.(?:css|js)|[^"?#:]*play/[^"?#:]+\.html)(?:\?v=\w+)?((?:#[^"]*)?")')

def stamp(page):
    def add(m):
        file = root / m[2].lstrip('/') if m[2].startswith('/') else page.parent / m[2]
        if m[1].startswith('href') and file.suffix == '.html':
            return m[0]  # an ordinary link, not a frame
        return f'{m[1]}{m[2]}?v={hashlib.sha256(file.read_bytes()).hexdigest()[:8]}{m[3]}'
    old = page.read_text(encoding='utf-8')
    new = link.sub(add, old)
    if new != old:
        page.write_text(new, encoding='utf-8')
        print('stamped', page.relative_to(root))

pages = [p for p in root.rglob('*.html') if '.git' not in p.parts]
for page in sorted(pages, key=lambda p: 'play' not in p.parts):  # frames first: their pages carry their version
    stamp(page)
