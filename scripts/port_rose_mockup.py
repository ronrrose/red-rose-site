"""Turn the mockup pages into site partials (page CSS + body markup + page scripts).

Usage: python3 -I scripts/port_rose_mockup.py <mockup_dir> content/rose

The mockup lives in the brand kit (homepage-mockup/). Rerun this after any mockup
change, then npm test: tests/rose-pages.test.ts checks the copy rules and wiring.
"""
import re
import sys
import pathlib

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
PAGES = {"index.html": "home.html", "shield.html": "managed-it.html", "credits.html": "credits.html", "studio.html": "studio.html", "labs.html": "labs.html", "accessibility.html": "accessibility.html"}


def port(html: str) -> str:
    head, body = html.split("<body>", 1)
    body = body.split("</body>", 1)[0]
    styles = re.findall(r"<style>([\s\S]*?)</style>", head)
    assert len(styles) == 2, "expected token style + page style"
    page_css = styles[1].strip("\n")
    # shared module scripts move to the layout; the review-only ?stand=float switch goes
    body = re.sub(r'<script type="module" src="assets/[^"]+"></script>\n?', "", body)
    body = re.sub(r"<script>if \(new URLSearchParams\(location.search\).get\('stand'\)[^\n]*</script>\n?", "", body)
    body = re.sub(r"<!--[\s\S]*?-->\n?", "", body)
    # pages and live links become site-relative
    body = re.sub(r'href="index\.html#', 'href="/#', body)
    body = re.sub(r'href="index\.html\?', 'href="/?', body)  # e.g. Rose's "Hear my tour": /?rose=play
    body = body.replace('href="index.html"', 'href="/"')
    body = re.sub(r'href="shield\.html(#[^"]*)?"', lambda m: 'href="/managed-it' + (m.group(1) or "") + '"', body)
    body = re.sub(r'href="credits\.html(#[^"]*)?"', lambda m: 'href="/credits' + (m.group(1) or "") + '"', body)
    body = re.sub(r'href="studio\.html(#[^"]*)?"', lambda m: 'href="/studio' + (m.group(1) or "") + '"', body)
    body = re.sub(r'href="labs\.html(#[^"]*)?"', lambda m: 'href="/ai-clinics' + (m.group(1) or "") + '"', body)
    body = re.sub(
        r'href="https://(?:www\.)?redrosetechnologies\.com(/[^"]*)?"',
        lambda m: 'href="' + (m.group(1) or "/") + '"',
        body,
    )
    # assets resolve from the site root on every page
    body = re.sub(r'(["\'(,]\s*)(assets|img|rose|work)/', r"\1/\2/", body)
    page_css = re.sub(r'(["\'(]\s*)(assets|img|rose)/', r"\1/\2/", page_css)
    # the checkup form posts JSON to the site's contact API (public/assets/site/checkup-form.js)
    body = body.replace(
        'action="mailto:info@redrosetechnologies.com" method="post" enctype="text/plain" data-endpoint=""',
        'action="/api/contact" method="post" data-checkup-form data-recaptcha-key="__RECAPTCHA_SITE_KEY__"',
    )
    body = re.sub(r"\n{3,}", "\n\n", body).strip("\n")
    return f"<style>\n{page_css}\n</style>\n{body}\n"


for name, dest in PAGES.items():
    if not (src / name).exists():
        raise SystemExit(f"missing mockup page: {name}")
    text = port((src / name).read_text())
    (out / dest).write_text(text)
    print(dest, len(text))
