#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Grantcheck 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (246, 243, 234)
CARD = (255, 253, 247)
INK = (27, 33, 26)
INK2 = (43, 51, 42)
MUT = (76, 84, 72)
FAINT = (95, 90, 74)
RULE = (216, 210, 194)
NAVY = (35, 75, 57)
SIGNAL = (138, 100, 16)
GREEN = (28, 92, 70)
TRACK = (228, 223, 210)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def sans_b(size):
    return _font(FONT_SANS_B, size)


def serif_b(size):
    return _font(FONT_SERIF_B, size)


def mono(size):
    return _font(FONT_MONO, size)


SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Grantcheck">\n'
    '<rect width="64" height="64" rx="13" fill="#234b39"/>\n'
    '<rect x="14" y="10" width="36" height="44" rx="3" fill="none" stroke="#f3efe2" stroke-width="3"/>\n'
    '<path d="M21 21h22M21 29h22M21 37h10" stroke="#b9cdbf" stroke-width="3" stroke-linecap="round"/>\n'
    '<path d="M31 44l5 5 9-11" stroke="#e3c778" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>\n'
    '</svg>\n'
)


def icons() -> None:
    (ASSETS / "favicon.svg").write_text(SVG, encoding="utf-8")
    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        s = size / 64
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 13 / 64), fill=NAVY)
        d.rounded_rectangle([14 * s, 10 * s, 50 * s, 54 * s], radius=int(3 * s), outline=(243, 239, 226), width=max(1, int(3 * s)))
        for y, x2 in [(21, 43), (29, 43), (37, 31)]:
            d.line([21 * s, y * s, x2 * s, y * s], fill=(185, 205, 191), width=max(1, int(3 * s)))
        d.line([31 * s, 44 * s, 36 * s, 49 * s], fill=(227, 199, 120), width=max(1, int(4 * s)))
        d.line([36 * s, 49 * s, 45 * s, 38 * s], fill=(227, 199, 120), width=max(1, int(4 * s)))
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(238, 234, 223), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(238, 234, 223), width=1)
    d.rectangle([0, 0, W, 10], fill=NAVY)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=NAVY)
    d.rounded_rectangle([75, 64, 107, 100], radius=3, outline=(243, 239, 226), width=3)
    for yy in (72, 80, 88):
        d.line([81, yy, 101 if yy < 88 else 91, yy], fill=(185, 205, 191), width=3)
    d.line([91, 94, 95, 98], fill=(227, 199, 120), width=3)
    d.line([95, 98, 102, 90], fill=(227, 199, 120), width=3)
    d.text((136, 50), "Grantcheck", font=serif_b(40), fill=INK)
    d.text((138, 106), "보조금 집행·정산 점검 · subsidy settlement", font=sans(17), fill=MUT)

    d.text((64, 168), "이 보조금은", font=serif_b(52), fill=INK)
    d.text((64, 234), "정산될 수 있는가", font=serif_b(52), fill=INK)
    d.text((64, 330), "교부 결정·용도 외 사용·증빙·집행기한·정산 2개월을", font=sans(22), fill=INK2)
    d.text((64, 366), "여덟 신호로 판정하고, 어긋난 사업을 짚습니다.", font=sans(22), fill=INK2)

    d.rounded_rectangle([742, 128, 1142, 512], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((770, 152), "표본 · 한빛공원관리공단 2026년", font=sans_b(19), fill=INK)
    d.rounded_rectangle([770, 188, 846, 266], radius=12, fill=(251, 243, 220), outline=SIGNAL, width=2)
    d.text((794, 206), "C", font=serif_b(40), fill=SIGNAL)
    d.text((866, 196), "73.1", font=serif_b(50), fill=NAVY)
    d.text((1004, 224), "/ 100", font=mono(21), fill=FAINT)

    bars = [(1, 0.83, "ok"), (2, 0.75, "bad"), (3, 0.84, "ok"), (4, 0.67, "bad"),
            (5, 0.83, "ok"), (6, 0.75, "mid"), (7, 0.42, "bad"), (8, 0.83, "ok"),
            (9, 0.70, "bad"), (10, 0.88, "ok"), (11, 0.59, "bad")]
    y = 300
    for num, ratio, kind in bars:
        d.text((770, y - 1), f"{num:02d}", font=mono(13), fill=MUT)
        L, R = 806, 1108
        d.rounded_rectangle([L, y, R, y + 8], radius=4, fill=TRACK)
        col = SIGNAL if kind == "bad" else GREEN
        d.rounded_rectangle([L, y, L + int((R - L) * min(1, ratio)), y + 8], radius=4, fill=col)
        y += 17
    d.text((770, 484), "용도 12.0/16 · 증빙 11.7/14 · 지적 19건", font=sans(15), fill=MUT)
    d.text((64, 536), "changgi.github.io/grantcheck · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
    print("icons + og.png written")
