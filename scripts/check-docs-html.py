"""Check generated docs HTML for nonempty navigation, headings and responsive TOC targets."""

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = Counter()
        self.toc = {"TableOfContents": [], "MobileTableOfContents": []}
        self.active_toc = None
        self.headings = []
        self.in_h1 = False
        self.in_title = False
        self.title = ""
        self.nav_link = None
        self.nav_names = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        element_id = attrs.get("id")
        if element_id:
            self.ids[element_id] += 1
        if tag == "nav" and element_id in self.toc:
            self.active_toc = element_id
        if tag == "a" and self.active_toc:
            self.toc[self.active_toc].append(attrs.get("href", ""))
        if tag == "h1":
            self.in_h1 = True
            self.headings.append("")
        if tag == "title":
            self.in_title = True
        if tag == "a" and "docs-nav-link" in attrs.get("class", "").split():
            self.nav_link = attrs.get("aria-label", "")

    def handle_data(self, data):
        if self.in_h1:
            self.headings[-1] += data
        if self.in_title:
            self.title += data
        if self.nav_link is not None:
            self.nav_link += data

    def handle_endtag(self, tag):
        if tag == "h1":
            self.in_h1 = False
        if tag == "title":
            self.in_title = False
        if tag == "nav":
            self.active_toc = None
        if tag == "a" and self.nav_link is not None:
            self.nav_names.append(self.nav_link.strip())
            self.nav_link = None


root = Path("public/docs")
pages = sorted(root.rglob("index.html"))
assert pages, "No documentation pages generated"
for path in pages:
    p = Page(path)
    # Hugo may generate a redirect rather than a documentation page.
    if "main-content" not in p.ids:
        continue
    assert len(p.headings) == 1 and p.headings[0].strip(), (path, "Empty or repeated H1")
    assert p.title.split("·")[0].strip(), (path, "Empty browser title")
    assert all(p.nav_names), (path, "Empty navigation label")
    assert all(n == 1 for n in p.ids.values()), (path, "Duplicate IDs")
    if p.toc["TableOfContents"]:
        assert p.toc["TableOfContents"] == p.toc["MobileTableOfContents"], (path, "Mismatched mobile outline")
    for href in p.toc["MobileTableOfContents"]:
        if href.startswith("#"):
            from urllib.parse import unquote
            assert unquote(href[1:]) in p.ids, (path, "Missing outline target", href)

for slug, name in (("fujioka", "Kosuke Fujioka"), ("hikae", "Hikaru Egashira"), ("sada", "Atsushi Sada")):
    p = Page(root / "author" / slug / "index.html")
    assert p.headings == [name] and name in p.title, (slug, "Incorrect author title")
legacy = Page(root / "rules/codeinjectioncritical/index.html")
assert legacy.ids["example-vulnerable-workflow"] == 1, "Legacy example anchor missing"
current = Page(root / "rules/code-injection/index.html")
assert current.ids["follow-the-example"] == 1, "Current example target missing"
print(f"Documentation HTML contracts checked across {len(pages)} files.")
