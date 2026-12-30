# 아스콘포장.com v2 — 스카이포장중기 정보형 홈페이지

2026-12-30 제작. 2026-12-28~29 제작한 한 페이지 홈페이지(v1)를 대신해, 정보 구성과 밀도를 높여 **멀티 페이지**로 다시 만든 정적 사이트입니다.
빌드 도구·서버 없이 GitHub Pages에서 그대로 뜨는 순수 HTML/CSS/JS이며, 폴더를 열어 `index.html`을 바로 열어도(file://) 사진·계산기가 동작합니다.

## 페이지

| 파일 | 내용 |
|---|---|
| `index.html` | 홈 — 무엇을 하는 곳인지, 정보 바로가기 6개, 물량 계산 예시, 최근 시공사진 6장, 서비스 소개 |
| `prices.html` | 아스콘 시세 — 최근 7일 관급 평균(도착도), 지역별, 규격별 23종, 조달청 다수공급자계약 사례, 혁신장터, 출처·기준일, 확인 못 한 항목 |
| `calculator.html` | 물량·비용 계산기 — 길이×폭×두께 → 면적·체적·톤수·덤프 대수·자재비 참고. 계산식·검산표 공개 |
| `plants.html` | 아스콘 공장 찾기 — 경기 58곳·인천 25곳(상호·소재지·대표전화), 검색·지역 필터 |
| `equipment.html` | 보유장비 8종 — 기존 `data/equipment.json`과 `assets/equipment/` 사진 활용, 용도·참고 제원·임대 안내 |
| `photos.html` | 시공사진 205장 — 기존 사진 그대로, 날짜별 묶음·날짜 선택·더 보기·라이트박스(좌우 밀기) |
| `guide.html` | 아스콘 포장 가이드 — 층 구조, 배합 종류(WC/MC/BB), 두께 기준, 시공 순서, 동절기(5℃), 품질·이음, FAQ |
| `contact.html` | 문의 — 전화·문자, 준비물 체크리스트, 문자 문의 문구 만들기(휴대폰 안에서만 처리) |

## 구조

```
저장소 루트/
├─ *.html                 ← 생성된 정적 페이지 (배포 대상)
├─ CNAME / .nojekyll / robots.txt / sitemap.xml / favicon.svg→assets/
├─ assets/
│  ├─ css/style.css       단일 CSS (모바일 우선, 390px ~ 1440px)
│  ├─ js/common.js        라이트박스·토스트·연도·전화번호 복사·홈 최근 사진
│  ├─ js/gallery.js       시공사진(날짜별 그룹·필터·더 보기)
│  ├─ js/equipment.js     장비 사진 크게 보기·분류 필터
│  ├─ js/calculator.js    물량·자재비 계산기
│  ├─ js/plants.js        공장 검색·지역 필터
│  ├─ js/contact.js       문자 문의 문구 만들기
│  ├─ photos/{thumb,full}/    시공사진 205장 (기존 그대로)
│  ├─ equipment/{thumb,full}/ 보유장비 사진 12장 (기존 그대로)
│  ├─ hero.webp · mini-finisher.webp · og-image.jpg · favicon.svg (기존 그대로)
├─ data/
│  ├─ photos.json / photos.js        시공사진 목록 205건 (+ scripts/add_photo.py가 둘 다 갱신)
│  ├─ equipment.json / equipment-data.js  보유장비 8종
│  ├─ plants.json                    경기·인천 공장 83곳
│  └─ sources.md                     출처·기준일·확인 못 한 항목 기록 (검증용)
└─ scripts/
   ├─ build_site.py        templates/ + data/plants.json → *.html, sitemap.xml 재생성
   ├─ templates/           base.html + 페이지별 본문 조각
   ├─ check_links.py       로컬 링크·이미지·앵커 점검
   └─ add_photo.py         새 현장 사진 추가 도우미 (기존 것 + photos.js 갱신)
```

## 미리보기

- 파일 탐색기에서 `index.html`을 열면 바로 보입니다(상대경로만 사용, fetch 없음).
- 복잡한 확인: 폴더에서 `python3 -m http.server 8000` → `http://localhost:8000/`.

## 고칠 때

- 본문을 고친 뒤에는 `python3 scripts/build_site.py`로 HTML을 다시 만듭니다(직접 HTML을 고쳤다면 다시 빌드하면 덮어써집니다).
- 공장 목록은 `data/plants.json`을 고치고 다시 빌드합니다.
- 새 시공사진은 `python3 scripts/add_photo.py 사진.jpg --date 2026-12-31 --caption "캡션(지역명 없이)"`.
- 링크 점검: `python3 scripts/check_links.py`.
- **지역명 규칙**: 제목·설명·캡션에 동·역·구 이름을 넣지 않습니다. 사진 속 간판·역명·번호판·얼굴은 모자이크된 것만 씁니다.
- **사업자 정보 자리**: 모든 페이지 발바닥글에 `<!-- 사업자 정보 자리 ... -->` 주석으로 표시. 사업자등록번호·대표자·주소를 확인한 뒤 주석을 풀어 넣습니다.

## 아직 하지 않은 일 (사용자 확인 후)

- GitHub 저장소 `tv2tv-cyber/-`의 `main` 브랜치에 반영했습니다.
- GitHub Pages 활성화와 DNS 변경은 별도로 진행합니다.
- `CNAME`은 기존과 같은 `xn--9t4b11ciwcivmp1f.com`입니다.
