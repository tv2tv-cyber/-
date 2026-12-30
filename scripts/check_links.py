#!/usr/bin/env python3
"""로컬 링크·이미지 경로 점검: 모든 HTML의 href/src와 CSS의 url()이 가리키는 로컬 파일이 있는지 확인."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
attr_re = re.compile(r'(?:href|src)\s*=\s*"([^"]+)"|(?:href|src)\s*=\s*\'([^\']+)\'')
css_url = re.compile(r'url\(([^)]+)\)')
problems = []
checked = 0

for html_file in sorted(ROOT.glob("*.html")):
    text = html_file.read_text(encoding="utf-8")
    for m in attr_re.finditer(text):
        url = (m.group(1) or m.group(2) or "").strip()
        if not url or url.startswith(("#", "http://", "https://", "mailto:", "tel:", "sms:", "data:", "javascript:")):
            continue
        target = url.split("#")[0].split("?")[0]
        if not target:
            continue
        p = (ROOT / target.lstrip("/")).resolve() if target.startswith("/") else (html_file.parent / target).resolve()
        checked += 1
        if not p.exists():
            problems.append(f"{html_file.name}: {url}")
    # in-page anchors
    for m in re.finditer(r'href="#([^"]+)"', text):
        anchor = m.group(1)
        if f'id="{anchor}"' not in text and f"id='{anchor}'" not in text:
            problems.append(f"{html_file.name}: missing anchor #{anchor}")

for css_file in sorted((ROOT / "assets" / "css").glob("*.css")):
    text = css_file.read_text(encoding="utf-8")
    for m in css_url.finditer(text):
        url = m.group(1).strip().strip('"\'')
        if url.startswith(("http", "data:")):
            continue
        checked += 1
        if not (css_file.parent / url).resolve().exists():
            problems.append(f"{css_file.name}: {url}")

# JS가 참조하는 데이터 파일
for js in (ROOT / "assets" / "js").glob("*.js"):
    text = js.read_text(encoding="utf-8")
    for m in re.finditer(r'["\']((?:data|assets)/[A-Za-z0-9_./-]+)["\']', text):
        rel = m.group(1)
        if rel.endswith("/"):
            continue
        checked += 1
        if not (ROOT / rel).exists():
            problems.append(f"{js.name}: {rel}")

print(f"checked {checked} local references")
if problems:
    print("PROBLEMS:")
    for p in problems:
        print(" -", p)
    sys.exit(1)
print("OK: 모든 로컬 링크·이미지 경로가 존재합니다.")
