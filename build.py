"""Build the public folder from trusted, author-written Markdown."""
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote
import json, re, shutil, subprocess
import markdown, yaml

root = Path(__file__).resolve().parent
out = root / "dist"
site = yaml.safe_load((root/"site.yml").read_text(encoding="utf8"))

class Index(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images, self.words = [], []
    def handle_starttag(self, tag, attrs):
        if tag == "img":
            self.images.append(dict(attrs)["src"])
            self.words.append(dict(attrs).get("alt", ""))
    def handle_data(self, text):
        self.words.append(text)

def published(path):
    try:
        first = subprocess.check_output(
            ["git","log","--diff-filter=A","--format=%as","--",str(path.relative_to(root))],
            cwd=root, stderr=subprocess.DEVNULL, text=True).splitlines()
        if first:
            return first[-1]
    except (OSError, subprocess.CalledProcessError):
        pass
    return date.today().isoformat()

def read_post(path):
    source = path.read_text(encoding="utf-8-sig").strip()
    meta = {}
    if source.startswith("---\n"):
        header, source = re.split(r"(?m)^---[ \t]*$", source[4:], maxsplit=1)
        meta = yaml.safe_load(header) or {}
    if meta.get("draft"):
        return
    heading = re.match(r"\s*#\s+(.+)", source)
    if heading:
        source = source[heading.end():]
    prefix = re.match(r"\d{4}-\d{2}-\d{2}", path.stem)
    day = str(meta.get("date") or (prefix[0] if prefix else published(path)))
    if re.fullmatch(r"[0-9]{4}-[0-9]{2}", day):
        date.fromisoformat(day + "-01")  # Validate the month without assigning a day.
    else:
        day = date.fromisoformat(day).isoformat()
    title = meta.get("title") or (heading[1] if heading else re.sub(r"^\d{4}-\d\d-\d\d[-_ ]*", "", path.stem) or path.stem)
    source, _, translation = source.partition("<!-- en -->")
    def convert(text):
        return markdown.markdown(text, extensions=["extra","sane_lists"])
    html = convert(source)
    english = dict(meta.get('en') or {})
    if translation.strip():
        english['html'] = convert(translation)

    index = Index()
    index.feed(html)
    plain = " ".join(index.words).strip()
    return dict(en=english, layout=meta.get("layout",""), camera=meta.get("camera",""), id=quote(path.stem), date=day,
                title=str(title), tag=str(meta.get("category") or "摄影"),
                img=meta.get("cover") or next(iter(index.images), "lake.svg"),
                location=meta.get("location",""), headline=meta.get("headline",title), excerpt=meta.get("excerpt",""), tags=meta.get("tags",[]), body=plain, html=html, count=len(index.images))

posts = [p for path in sorted((root/"posts").glob("*.md")) if (p:=read_post(path))]
posts.sort(key=lambda p:p["date"], reverse=True)
if out.exists():
    shutil.rmtree(out)
shutil.copytree(root/"theme", out)
(out/"content.js").write_text("const site="+json.dumps(site,ensure_ascii=False)+
    ";\nconst posts="+json.dumps(posts,ensure_ascii=False)+";\n",encoding="utf8")
print(f"{len(posts)} posts, {sum(p['count'] for p in posts)} images")

# Keep direct links from the old site working. Each page loads the same
# viewer, with an initial route used only on entry (including direct refresh).
shell = (out / "index.html").read_text(encoding="utf8")
def page(path, route, lang):
    folder = out / path
    folder.mkdir(parents=True, exist_ok=True)
    prefix = "../" * len(path.parts)
    html = shell.replace('href="style.css"', f'href="{prefix}style.css"')
    for name in ("content.js", "app.js"):
        html = html.replace(f'src="{name}"', f'src="{prefix}{name}"')
    initial = f'<script>window.entryLang="{lang}";history.replaceState(null,"","{prefix}"+(location.hash||"{route}"))</script>'
    (folder / "index.html").write_text(html.replace("<body>", "<body>"+initial), encoding="utf8")

page(Path("en"), "", "en")
for lang in ("zh","en"):
    base = Path("en") if lang=="en" else Path()
    page(base / "posts", "#archive", lang)
    page(base / "gallery", "#gallery", lang)
    for post in posts:
        slug = unquote(post["id"])
        if slug not in ("", ".", ".."):
            page(base / "posts" / slug, "#post/" + post["id"], lang)
