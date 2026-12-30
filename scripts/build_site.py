#!/usr/bin/env python3
"""아스콘포장.com v2 정적 사이트 빌드 스크립트(로컬 전용).

scripts/templates/*.html 조각과 머리글·메뉴·바닥글을 합쳐
같은 폴더의 *.html 정적 파일을 만든다. 배포할 때는 생성된 HTML만 쓰면 된다.

실행: python3 scripts/build_site.py
"""
from pathlib import Path
import json
import html
import re

ROOT = Path(__file__).resolve().parent.parent
TPL = Path(__file__).resolve().parent / "templates"

SITE = "https://xn--9t4b11ciwcivmp1f.com"
PHONE_TEL = "tel:01039226665"
PHONE_SMS = "sms:01039226665"
PHONE_DISPLAY = "010-3922-6665"

NAV = [
    ("index", "index.html", "홈"),
    ("prices", "prices.html", "시세"),
    ("calculator", "calculator.html", "물량 계산"),
    ("plants", "plants.html", "공장"),
    ("equipment", "equipment.html", "장비"),
    ("photos", "photos.html", "시공사진"),
    ("guide", "guide.html", "가이드"),
    ("contact", "contact.html", "문의"),
]

PAGES = [
    dict(key="index", file="index.html", title="아스콘포장.com | 스카이포장중기 · 아스콘 포장 시공·장비임대 · 아스콘 정보",
         desc="스카이포장중기 공식 홈페이지. 아스콘 시세, 물량·비용 계산기, 전국(수도권) 아스콘 공장 찾기, 보유장비(미니피니셔 등) 임대 안내, 시공사진 205장, 아스콘 포장 가이드를 한곳에서.",
         scripts=["data/photos.js", "assets/js/common.js"]),
    dict(key="prices", file="prices.html", title="아스콘 시세 — 배합·규격별 단가와 기준일 | 아스콘포장.com",
         desc="아스콘 최근 시세(표층 WC-2, 기층 BB-2, 순환아스콘)와 조달청 다수공급자계약 단가, 지역별 시세를 출처·기준일과 함께 정리했습니다.",
         scripts=["assets/js/common.js"]),
    dict(key="calculator", file="calculator.html", title="아스콘 물량·자재비 계산기 — 면적·톤수·덤프 대수 | 아스콘포장.com",
         desc="길이×폭×두께로 아스콘 면적(㎡), 체적(㎥), 중량(t), 15톤·25톤 덤프 대수와 자재비 참고 범위를 계산합니다. 계산식 공개.",
         scripts=["assets/js/common.js", "assets/js/calculator.js"]),
    dict(key="plants", file="plants.html", title="아스콘 공장 찾기 — 경기·인천 83곳 목록 | 아스콘포장.com",
         desc="경기·인천 지역 아스콘 공장의 상호·소재지·대표전화 목록. 출처와 조회 기준일을 표시하고 검색·지역 필터를 제공합니다.",
         scripts=["assets/js/common.js", "assets/js/plants.js"]),
    dict(key="equipment", file="equipment.html", title="보유장비·임대 — 피니셔·미니피니셔·롤러 | 스카이포장중기",
         desc="스카이포장중기 보유장비 8종(피니셔, 미니피니셔 HANTA F14C·F1741CZ, 마가담, 타이어롤러, 단뎀, 콤비롤러, 비후다, 유제)의 용도·사진과 임대 안내.",
         scripts=["data/equipment-data.js", "assets/js/common.js", "assets/js/equipment.js"]),
    dict(key="photos", file="photos.html", title="시공사진 205장 — 날짜별 현장 기록 | 스카이포장중기",
         desc="스카이포장중기가 직접 찍은 아스콘 포장 시공사진 205장을 날짜별로 정리했습니다. 포설·다짐·미니피니셔·롤러 작업 현장.",
         scripts=["data/photos.js", "assets/js/common.js", "assets/js/gallery.js"]),
    dict(key="guide", file="guide.html", title="아스콘 포장 가이드 — 배합 종류·두께·시공 순서·동절기 | 아스콘포장.com",
         desc="아스콘 배합 종류(WC·MC·BB) 차이, 표층 두께 기준, 절단·프라임코트·포설·다짐·이음 순서, 기온 5℃ 동절기 시공 기준, 자주 묻는 질문을 국가건설기준(KCS·KDS) 근거와 함께 정리.",
         scripts=["assets/js/common.js"]),
    dict(key="contact", file="contact.html", title="문의 — 전화·문자 상담, 준비하면 좋은 것 | 스카이포장중기",
         desc="스카이포장중기 아스콘 포장 시공·장비 임대 문의. 전화 010-3922-6665, 문자 상담 시 알려 주시면 좋은 현장 정보 체크리스트와 문의 문구 만들기.",
         scripts=["assets/js/common.js", "assets/js/contact.js"]),
]


def header(active_key: str) -> str:
    tabs = []
    for key, href, label in NAV:
        cur = ' aria-current="page"' if key == active_key else ""
        cls = ' class="tab-hot"' if key == "contact" else ""
        tabs.append(f'      <a href="{href}"{cls}{cur}>{label}</a>')
    tabs_html = "\n".join(tabs)
    return f'''<header class="site-header">
  <div class="header-top">
    <a class="brand" href="index.html" aria-label="스카이포장중기 홈으로">
      <span class="brand-mark" aria-hidden="true">S<span>///</span></span>
      <span>스카이포장중기<small>SKY PAVING &amp; EQUIPMENT · 아스콘포장.com</small></span>
    </a>
    <a class="header-tel" href="{PHONE_TEL}">☎ {PHONE_DISPLAY}</a>
  </div>
  <nav class="tabs" aria-label="주요 메뉴">
{tabs_html}
  </nav>
</header>'''


FOOTER = f'''<footer class="site-footer">
  <div class="wrap footer-inner">
    <div>
      <strong>스카이포장중기</strong> · 아스콘 포장 시공 · 포장장비 임대<br>
      전화·문자 <a href="{PHONE_TEL}">{PHONE_DISPLAY}</a> · 도메인 <strong>아스콘포장.com</strong><br>
      네이버 블로그 <a href="https://blog.naver.com/tv2tv" target="_blank" rel="noopener">blog.naver.com/tv2tv ↗</a>
      <!-- 사업자 정보 자리 (확인 후 기재): 사업자등록번호 · 대표자명 · 사업장 주소 · 이메일
      <br>사업자등록번호 000-00-00000 · 대표자 ○○○ · 주소 ○○○ · 이메일 ○○○ -->
    </div>
    <div>
      <div class="footer-links">
        <a href="prices.html">아스콘 시세</a>
        <a href="calculator.html">물량 계산기</a>
        <a href="plants.html">아스콘 공장</a>
        <a href="equipment.html">보유장비</a>
        <a href="photos.html">시공사진</a>
        <a href="guide.html">포장 가이드</a>
        <a href="contact.html">문의</a>
      </div>
      <p class="note" style="margin-top:8px">시세·공장 정보는 조달청 나라장터, 한국산업단지공단 등 공개 자료를 바탕으로 하며 각 페이지에 기준일을 표시합니다. 실제 견적·단가는 현장 확인 후 안내합니다.</p>
      <small>© <span data-year>2026</span> 스카이포장중기 SKY PAVING</small>
    </div>
  </div>
</footer>

<div class="mobile-contact" aria-label="빠른 문의">
  <a href="{PHONE_TEL}">전화 상담 {PHONE_DISPLAY}</a>
  <a href="{PHONE_SMS}">문자 문의</a>
</div>'''


JSONLD_INDEX = '''<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"스카이포장중기","alternateName":["스카이 포장 중기","아스콘포장.com","아스콘포장닷컴"],"url":"https://xn--9t4b11ciwcivmp1f.com/","telephone":"+82-10-3922-6665","description":"아스콘 포장 시공과 미니피니셔 등 포장장비 임대, 아스콘 시세·물량 계산·공장 정보를 제공하는 스카이포장중기 공식 홈페이지.","contactPoint":{"@type":"ContactPoint","telephone":"+82-10-3922-6665","contactType":"시공·장비 임대 문의","availableLanguage":"Korean"}}</script>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"스카이포장중기 · 아스콘포장.com","url":"https://xn--9t4b11ciwcivmp1f.com/","inLanguage":"ko-KR"}</script>'''

FAQ_ITEMS = [
    ("견적은 어떻게 정해지나요?", "현장 위치·면적·두께, 기존 포장 상태, 진입 조건, 장비 구성, 운송 거리, 작업 시기에 따라 달라집니다. 면적과 희망 두께를 알려주시면 필요한 아스콘 물량과 장비 구성을 가늠해 상담해 드립니다."),
    ("덧씌우기와 전체 교체는 어떻게 다른가요?", "기존 포장이 단단하고 균열·침하가 적으면 표층만 덧씌우기(4~5cm 내외)를 합니다. 아래가 약해졌거나 파손이 깊으면 아스콘층을 걷어내고 보조기층을 다시 다진 뒤 기층과 표층을 새로 깝니다."),
    ("비 오는 날에도 시공하나요?", "아니요. 비·안개, 표면이 젖거나 얼어 있으면 시공하지 않는 것이 기준입니다(KCS 44 50 10 3.4.7). 비가 그친 뒤 노면이 마른 뒤 시공합니다."),
    ("겨울(동절기)에도 시공이 되나요?", "기온이 5℃ 이하이면 원칙적으로 가열 아스콘 시공을 하지 않습니다. 낮 기온이 5℃ 이상으로 올라가는 날 표면이 마른 상태에서 진행하며, 동절기에는 혼합물 온도를 일반보다 높게(포설 160℃ 이상) 관리합니다."),
    ("공사 후 언제부터 차가 다닐 수 있나요?", "다짐 뒤 24시간 이내에는 차량 통행을 삼가는 것이 원칙이고, 부득이 먼저 열 때는 표면 온도가 40℃ 이하(감독 승인 시 50℃ 이하)여야 합니다."),
    ("장비만 빌릴 수 있나요?", "네. 미니피니셔(HANTA F14C·F1741CZ), 피니셔, 마가담, 타이어롤러, 단뎀, 콤비롤러 등 보유장비 임대를 상담합니다."),
]


def jsonld_guide() -> str:
    q = [{"@type": "Question", "name": n, "acceptedAnswer": {"@type": "Answer", "text": a}} for n, a in FAQ_ITEMS]
    obj = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": q}
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + "</script>"


def plants_rows() -> str:
    data = json.loads((ROOT / "data" / "plants.json").read_text(encoding="utf-8"))
    rows = []
    for p in data["plants"]:
        name = html.escape(p["name"])
        area = html.escape(p["area"])
        note = html.escape(p.get("note", ""))
        search = html.escape((p["name"] + " " + p["area"] + " " + p.get("note", "")).lower())
        tel = p.get("tel", "")
        if tel:
            tel_cell = f'<a href="{p["tel_href"]}">{tel}</a>'
        else:
            tel_cell = '<span style="color:#98a59d">전화 정보 없음</span>'
        closed = p.get("closed")
        cls = ' class="closed"' if closed else ""
        badge = '<span class="badge warn">폐쇄 표시</span>' if closed else ""
        rows.append(
            f'        <tr{cls} data-region="{p["region"]}" data-search="{search}">'
            f'<td><span class="region-badge">{p["region"]}</span></td>'
            f'<td><b>{name}</b></td>'
            f'<td>{area}</td>'
            f'<td class="tel">{tel_cell}</td>'
            f'<td>{note} {badge}</td></tr>'
        )
    return "\n".join(rows)


def build():
    skeleton = (TPL / "base.html").read_text(encoding="utf-8")
    built = []
    for page in PAGES:
        body = (TPL / (page["key"] + ".html")).read_text(encoding="utf-8").strip()
        body = body.replace("{{PLANTS_ROWS}}", plants_rows())
        page_html = skeleton
        page_html = page_html.replace("{{TITLE}}", page["title"])
        page_html = page_html.replace("{{DESC}}", page["desc"])
        page_html = page_html.replace("{{PATH}}", "" if page["file"] == "index.html" else page["file"])
        page_html = page_html.replace("{{HEADER}}", header(page["key"]))
        page_html = page_html.replace("{{FOOTER}}", FOOTER)
        page_html = page_html.replace("{{BODY}}", body)
        scripts = "\n".join(f'<script src="{s}"></script>' for s in page["scripts"])
        extra = ""
        if page["key"] == "index":
            extra = JSONLD_INDEX
        elif page["key"] == "guide":
            extra = jsonld_guide()
        page_html = page_html.replace("{{HEAD_EXTRA}}", extra)
        page_html = page_html.replace("{{SCRIPTS}}", scripts)
        out = ROOT / page["file"]
        out.write_text(page_html, encoding="utf-8")
        built.append((page["file"], len(page_html)))
    # sitemap.xml
    urls = []
    for page in PAGES:
        loc = SITE + "/" + ("" if page["file"] == "index.html" else page["file"])
        urls.append(f"  <url><loc>{loc}</loc><lastmod>2026-12-30</lastmod></url>")
    sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(urls) + "\n</urlset>\n"
    (ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8")
    print("built:", ", ".join(f"{f} ({n:,}bytes)" for f, n in built))


if __name__ == "__main__":
    build()
