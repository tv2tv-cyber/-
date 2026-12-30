#!/usr/bin/env python3
"""새 현장 사진을 홈페이지(시공사진)에 추가하는 도우미.

사용 예 (저장소 루트에서 실행):
  python3 scripts/add_photo.py 현장1.jpg 현장2.jpg --date 2026-12-29 --caption "12월 29일 미니피니셔 아스콘 포설"
  python3 scripts/add_photo.py 현장1.jpg --caption "골목길 아스콘 포장"            # 날짜는 오늘로 들어감
  python3 scripts/add_photo.py 옛사진.jpg --undated --caption "하천변 산책로 포장"   # 날짜 미확인

하는 일:
  1) 사진을 EXIF 회전에 맞춰 바로 세우고
     - assets/photos/thumb/<이름>.webp  (긴 변 최대 560px, 품질 75)
     - assets/photos/full/<이름>.webp   (긴 변 최대 1200px, 품질 78)
     로 저장합니다.
  2) data/photos.json 맨 위에
     {"id", "date", "caption", "thumb", "full", "w", "h"} 항목을 추가합니다.
  3) sitemap.xml 의 <lastmod> 를 추가한 날짜로 갱신합니다.
  4) git 커밋·푸시는 하지 않습니다 (직접 확인 후 올려 주세요).

주의: caption 에는 지역명(동·역 이름)을 넣지 않습니다.
      사진 속 사람 얼굴·차량 번호판·간판은 미리 가려서 넣어 주세요.
"""
import argparse
import datetime
import json
import os
import re
import sys
import time
from pathlib import Path

from PIL import Image, ImageOps

SITE = Path(__file__).resolve().parent.parent
DATA = SITE / 'data' / 'photos.json'
SITEMAP = SITE / 'sitemap.xml'
THUMB_DIR = SITE / 'assets' / 'photos' / 'thumb'
FULL_DIR = SITE / 'assets' / 'photos' / 'full'

FULL_MAX = 1200
THUMB_MAX = 560
FULL_Q = 78
THUMB_Q = 75

KST = datetime.timezone(datetime.timedelta(hours=9))


def to_rgb(raw: Image.Image) -> Image.Image:
    im = ImageOps.exif_transpose(raw)
    if im.mode in ('RGBA', 'LA', 'P'):
        rgba = im.convert('RGBA')
        bg = Image.new('RGB', rgba.size, (24, 52, 44))
        bg.paste(rgba, mask=rgba.split()[-1])
        return bg
    return im.convert('RGB')


def save_pair(src: Path, name: str):
    with Image.open(src) as raw:
        im = to_rgb(raw)
        full = im.copy()
        full.thumbnail((FULL_MAX, FULL_MAX), Image.LANCZOS)
        full_path = FULL_DIR / (name + '.webp')
        full.save(full_path, 'WEBP', quality=FULL_Q, method=4)
        thumb = im.copy()
        thumb.thumbnail((THUMB_MAX, THUMB_MAX), Image.LANCZOS)
        thumb_path = THUMB_DIR / (name + '.webp')
        thumb.save(thumb_path, 'WEBP', quality=THUMB_Q, method=4)
        return full.size


def main():
    parser = argparse.ArgumentParser(description='스카이포장중기 홈페이지 시공사진 추가')
    parser.add_argument('files', nargs='+', help='추가할 사진 파일 경로 (jpg/png/webp)')
    parser.add_argument('--caption', action='append', required=True,
                        help='사진 설명. 파일마다 다르면 파일 수만큼 반복해서 지정')
    parser.add_argument('--date', help='작업 날짜 YYYY-MM-DD (기본: 오늘)')
    parser.add_argument('--undated', action='store_true', help='날짜 미확인으로 추가')
    args = parser.parse_args()

    files = [Path(f).expanduser() for f in args.files]
    for f in files:
        if not f.is_file():
            sys.exit(f'사진 파일을 찾을 수 없습니다: {f}')

    captions = args.caption
    if len(captions) == 1:
        captions = captions * len(files)
    if len(captions) != len(files):
        sys.exit('--caption 은 1개(모든 사진 공통) 또는 사진 수만큼 지정해 주세요.')

    today = datetime.datetime.now(KST).strftime('%Y-%m-%d')
    if args.undated:
        work_date = ''
        date_part = 'undated'
    else:
        work_date = args.date or today
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', work_date):
            sys.exit('--date 는 YYYY-MM-DD 형식으로 지정해 주세요.')
        date_part = work_date.replace('-', '')

    THUMB_DIR.mkdir(parents=True, exist_ok=True)
    FULL_DIR.mkdir(parents=True, exist_ok=True)
    photos = json.loads(DATA.read_text(encoding='utf-8'))

    stamp = datetime.datetime.now(KST).strftime('%H%M%S')
    new_entries = []
    for i, (src, caption) in enumerate(zip(files, captions), 1):
        caption = caption.strip()
        if not caption:
            sys.exit('사진 설명(caption)이 비어 있습니다.')
        suffix = '' if len(files) == 1 else f'-{i}'
        pid = f'paving-{date_part if date_part != "undated" else "undated"}_{stamp}{suffix}'
        name = f'{date_part}_{pid}'
        # 같은 이름이 이미 있으면 덮어쓰지 않고 거부
        if any(p.get('id') == pid for p in photos) or (FULL_DIR / (name + '.webp')).exists():
            pid += f'-{i}'
            name = f'{date_part}_{pid}'
        time.sleep(0.01)
        w, h = save_pair(src, name)
        entry = {
            'id': pid,
            'date': work_date,
            'caption': caption,
            'thumb': f'assets/photos/thumb/{name}.webp',
            'full': f'assets/photos/full/{name}.webp',
            'w': w,
            'h': h,
        }
        new_entries.append(entry)
        print(f'추가: {src.name} -> {name}.webp ({w}x{h}) · {caption}')

    # 맨 위에 추가 (입력 순서 유지)
    photos[0:0] = new_entries
    DATA.write_text(json.dumps(photos, ensure_ascii=False, indent=1), encoding='utf-8')
    # v2: 스크립트 태그용 data/photos.js 도 함께 갱신 (file:// 에서도 사진이 보이도록)
    (DATA.parent / 'photos.js').write_text(
        '/* data/photos.json → 스크립트 태그용 (file:// 에서도 열리도록) */\nwindow.SKY_PHOTOS = '
        + json.dumps(photos, ensure_ascii=False) + ';\n',
        encoding='utf-8',
    )

    # sitemap lastmod 갱신
    if SITEMAP.exists():
        lastmod = work_date or today
        xml = SITEMAP.read_text(encoding='utf-8')
        xml = re.sub(r'<lastmod>[^<]*</lastmod>', f'<lastmod>{lastmod}</lastmod>', xml)
        SITEMAP.write_text(xml, encoding='utf-8')

    print(f'완료: data/photos.json 총 {len(photos)}장 · sitemap lastmod 갱신')
    print('다음 단계: 변경 내용을 확인한 뒤 git add · commit · push 하면 홈페이지에 반영됩니다.')


if __name__ == '__main__':
    main()
