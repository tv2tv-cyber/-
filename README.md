# 스카이포장중기 · 아스콘포장.com — 정적 홈페이지 (GitHub Pages용)

`아스콘포장.com` 공개 페이지 백업(2026-12-28)을 바탕으로 만든 **정적 홈페이지**입니다.
서버·데이터베이스·로그인 없이 GitHub Pages에서 0원으로 운영할 수 있습니다.

## 폴더 구성

```
index.html                 홈페이지 본문 (단일 페이지)
CNAME                      사용자 도메인: xn--9t4b11ciwcivmp1f.com
.nojekyll                  GitHub Pages에서 Jekyll 처리 건너뛰기
favicon.svg / robots.txt / sitemap.xml
assets/
  css/style.css            스타일 (외부 CDN 없음)
  js/app.js                장비·시공사진 렌더링, 날짜 필터, 더 보기, 라이트박스
  hero.webp, mini-finisher.webp, og-image.jpg
  equipment/thumb/*.webp   보유장비 썸네일 (긴 변 최대 560px)
  equipment/full/*.webp    보유장비 큰 사진 (긴 변 최대 1200px)
  photos/thumb/*.webp      시공사진 썸네일 (긴 변 최대 560px, 품질 75)
  photos/full/*.webp       시공사진 큰 사진 (긴 변 최대 1200px, 품질 78)
data/
  photos.json              시공사진 목록 (최신순 200장)
  equipment.json           보유장비 8종
scripts/
  add_photo.py             새 현장 사진 추가 도우미
```

## 로컬에서 미리보기

이 폴더에서 간단한 웹 서버를 띄운 뒤 브라우저로 엽니다. (파일을 직접 두 번 클릭하면
`data/*.json`을 읽지 못해 목록이 비어 보입니다.)

```bash
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 열기
```

## 새 현장 사진 추가하기

사진은 **미리 모자이크(얼굴·번호판·간판)를 한 파일**로 준비하고, 설명(캡션)에는
지역명(동·역 이름)을 넣지 않습니다.

```bash
# 한 장 추가 (날짜는 오늘로 들어감)
python3 scripts/add_photo.py 현장사진.jpg --caption "미니피니셔 아스콘 포설과 롤러 다짐"

# 날짜 지정 / 여러 장 / 날짜 미확인
python3 scripts/add_photo.py 1.jpg 2.jpg --date 2026-12-29 --caption "골목길 아스콘 포장"
python3 scripts/add_photo.py 옛사진.jpg --undated --caption "하천변 산책로 포장"
```

이 스크립트가 하는 일:
1. 사진을 EXIF 회전에 맞춰 세우고 썸네일(560px)·큰 사진(1200px) WebP로 저장
2. `data/photos.json` 맨 위에 항목 추가 (`id`, `date`, `caption`, `thumb`, `full`, `w`, `h`)
3. `sitemap.xml`의 `lastmod` 갱신

그다음 변경 내용을 확인하고 커밋·푸시하면 홈페이지에 반영됩니다.

```bash
git add -A
git commit -m "시공사진 N장 추가 (2026-12-29)"
git push
```

직접 추가할 때는 `data/photos.json` 배열 맨 위에 아래 형식의 항목을 넣으면 됩니다.

```json
{
  "id": "paving-20261229_143015",
  "date": "2026-12-29",
  "caption": "현장 설명",
  "thumb": "assets/photos/thumb/파일이름.webp",
  "full": "assets/photos/full/파일이름.webp",
  "w": 1200,
  "h": 900
}
```

`date`가 빈 문자열(`""`)이면 "날짜 미확인"으로 분류됩니다.

## 보유장비 바꾸기

`data/equipment.json`의 `items` 배열을 고치면 보유장비 카드(이름·분류·설명·사진)가 바뀝니다.
사진 파일은 `assets/equipment/thumb/`와 `assets/equipment/full/`에 같은 이름으로 넣습니다.

## GitHub Pages 배포 (참고)

```bash
cd sky-paving-site
git init -b main
git add -A
git commit -m "스카이포장중기 새 홈페이지"
gh repo create sky-paving-site --public --source=. --remote=origin --push
```

GitHub 저장소 → **Settings → Pages**
- Source: `Deploy from a branch`
- Branch: `main` / 폴더 `/ (root)` → Save
- Custom domain: `xn--9t4b11ciwcivmp1f.com` → Save
- DNS 확인 후 **Enforce HTTPS** 체크

가비아 DNS (도메인 DNS 관리) — *기존 홈페이지에서 새 홈페이지로 전환할 때만 변경*
- A 레코드 (호스트 `@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- AAAA 레코드 (선택): `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
- CNAME (호스트 `www`): `<GitHub아이디>.github.io`
