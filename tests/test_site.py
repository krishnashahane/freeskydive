"""The website in site/ stays honest, consistent and safe to serve.

site/ is deployed as static files with a strict Content-Security-Policy, so an
inline script or style would silently break; a link to a missing page or a
stale installer would break installs.
"""

import json
import re
from html.parser import HTMLParser
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
PAGES = sorted(SITE.rglob("*.html"))


class _Collect(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.inline_scripts, self.style_attrs, self.style_tags, self.ids = [], 0, 0, 0, set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if "style" in a:
            self.style_attrs += 1
        if tag == "style":
            self.style_tags += 1
        if tag == "script" and not a.get("src") and a.get("type") != "application/ld+json":
            self.inline_scripts += 1
        for key in ("href", "src"):
            if a.get(key):
                self.links.append(a[key])
        if any(k.startswith("on") for k in a):
            self.inline_scripts += 1


def _parse(page: Path) -> _Collect:
    c = _Collect()
    c.feed(page.read_text(encoding="utf-8"))
    return c


def test_there_are_pages():
    assert (SITE / "index.html") in PAGES and (SITE / "privacy" / "index.html") in PAGES


def test_the_served_installer_is_the_tested_one():
    assert (SITE / "install.sh").read_bytes() == (ROOT / "docs" / "install.sh").read_bytes()


@pytest.mark.parametrize("page", PAGES, ids=lambda p: str(p.relative_to(SITE)))
def test_no_inline_script_or_style(page):
    c = _parse(page)
    assert c.inline_scripts == 0 and c.style_attrs == 0 and c.style_tags == 0


def _redirects() -> set[str]:
    cfg = json.loads((SITE / "vercel.json").read_text(encoding="utf-8"))
    return {r["source"] for r in cfg.get("redirects", []) if ":" not in r["source"]}


def test_redirects_go_to_the_project_over_https():
    cfg = json.loads((SITE / "vercel.json").read_text(encoding="utf-8"))
    for r in cfg["redirects"]:
        assert r["destination"].startswith("https://github.com/krishnashahane/freeskydive"), r
        assert r["permanent"] is False, r


@pytest.mark.parametrize("page", PAGES, ids=lambda p: str(p.relative_to(SITE)))
def test_internal_links_resolve(page):
    c = _parse(page)
    home_ids = _parse(SITE / "index.html").ids
    for link in c.links:
        if link.startswith(("http://", "https://", "mailto:")):
            assert link.startswith("https://"), link
            continue
        path, _, frag = link.partition("#")
        if path in _redirects():
            continue
        if not path:
            assert frag in c.ids, link
            continue
        target = SITE / path.lstrip("/")
        if path.endswith("/"):
            target = target / "index.html"
        elif not target.suffix:
            target = target.with_suffix(".html") if target.with_suffix(".html").exists() else target / "index.html"
        assert target.exists(), link
        if frag and target == SITE / "index.html":
            assert frag in home_ids, link


@pytest.mark.parametrize("page", PAGES, ids=lambda p: str(p.relative_to(SITE)))
def test_pages_name_only_this_project(page):
    text = page.read_text(encoding="utf-8").lower()
    for word in ("freefall", "fork", "claude"):
        assert word not in text, f"{word!r} in {page.name}"


# Pages name no company, vendor or developer: links go through the redirects
# in vercel.json, and models are described by kind.
NAMES = (
    "openai", "chatgpt", "anthropic", "gemini", "google", "nvidia", "microsoft", "apple",
    "github", "openrouter", "deepseek", "ollama", "lm studio", "lmstudio", "vllm",
    "krishna", "shahane", "walid", "boulanouar",
)


@pytest.mark.parametrize("page", PAGES, ids=lambda p: str(p.relative_to(SITE)))
def test_pages_name_no_company_or_developer(page):
    text = page.read_text(encoding="utf-8").lower()
    for word in NAMES:
        assert word not in text, f"{word!r} in {page.relative_to(SITE)}"


def test_security_headers_are_configured():
    cfg = json.loads((SITE / "vercel.json").read_text(encoding="utf-8"))
    headers = {
        h["key"].lower(): h["value"] for rule in cfg["headers"] if rule["source"] == "/(.*)" for h in rule["headers"]
    }
    csp = headers["content-security-policy"]
    assert "default-src 'none'" in csp and "script-src 'self'" in csp and "frame-ancestors 'none'" in csp
    assert "'unsafe-inline'" not in csp and "'unsafe-eval'" not in csp
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["x-frame-options"] == "DENY"
    assert re.match(r"max-age=\d{8,}", headers["strict-transport-security"])
