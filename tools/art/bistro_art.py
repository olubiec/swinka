"""Bakes the art of the mobile game Cuy's Veggie Bistro (web/bistro).

Reads existing repo sprites, draws the kitchen, the tables and the dishes, writes
web/bistro/assets/{atlas.png,atlas.js,pigs/*.png,bg_*.png}. Run from the repo root.
"""
import colorsys
import glob
import json
import math
import os
import random
import sys
from PIL import Image, ImageColor, ImageDraw

OUT = 'web/bistro/assets'
GRASS_TOP, PATH_X = 66, (113, 154)   # the painted path in assets/world/bg/garden_*.png
INK = '#3a1d17'
W0, W1, W2, W3, W4 = '#47281c', '#6f4328', '#9b6238', '#c58a52', '#e3b27a'
CR0, CR1, CR2, CR3 = '#b79d78', '#d9c096', '#efdcb8', '#fbf0d9'
H0, H1, H2, H3 = '#a97a2f', '#d1a548', '#e9c871', '#f6e2a0'
G0, G1, G2, G3, G4 = '#2f4234', '#475f3f', '#6c8050', '#97a569', '#c3c98a'
B1, B2, B3, B4 = '#3f5a68', '#5f7f87', '#8da9a8', '#b9c9c4'
R0, R1, R2, R3 = '#8c4237', '#b8604a', '#d9876b', '#f2b5a0'
O1, O2, O3 = '#c8622a', '#e98c42', '#f7b46e'
P0, P1, P2 = '#382538', '#54394f', '#7a5a6b'

sprites = {}


def new(w, h):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def outline(im, col=INK):
    """1 px outline around every opaque pixel."""
    w, h = im.size
    src, out = im.load(), im.copy()
    o = out.load()
    c = Image.new('RGBA', (1, 1), col).getpixel((0, 0))
    for y in range(h):
        for x in range(w):
            if src[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                a, b = x + dx, y + dy
                if 0 <= a < w and 0 <= b < h and src[a, b][3]:
                    o[x, y] = c
                    break
    return out


def put(name, im, line=True):
    sprites[name] = outline(im) if line else im


def dots(d, pts, col):
    for p in pts:
        d.point(p, col)


# ---------- furniture ----------
def counter_body(d, x, y, w, h, top=W4):
    d.rectangle((x, y, x + w - 1, y + 4), top)
    d.line((x, y, x + w - 1, y), CR2)
    d.line((x, y + 5, x + w - 1, y + 5), W0)
    d.rectangle((x + 1, y + 6, x + w - 2, y + h - 1), W2)
    d.line((x + 1, y + 6, x + w - 2, y + 6), W1)
    d.line((x + 1, y + h - 2, x + w - 2, y + h - 2), W1)


def panel(d, x, y, w, h, base=W2, hi=W3, lo=W1):
    d.rectangle((x, y, x + w - 1, y + h - 1), W0)
    d.rectangle((x + 1, y + 1, x + w - 2, y + h - 2), base)
    d.line((x + 1, y + 1, x + w - 2, y + 1), hi)
    d.line((x + 1, y + h - 2, x + w - 2, y + h - 2), lo)


def station_board():
    im, d = new(58, 48)
    counter_body(d, 1, 18, 56, 28)
    for i in range(3):
        panel(d, 4 + i * 18, 26, 15, 16)
        d.rectangle((10 + i * 18, 32, 12 + i * 18, 33), H2)
    d.rectangle((14, 14, 42, 18), W3); d.line((14, 14, 42, 14), W4); d.line((14, 18, 42, 18), W1)
    # carrot, cucumber slices, lettuce, knife
    d.rectangle((17, 11, 25, 13), O2); d.line((17, 11, 24, 11), O3); d.rectangle((26, 10, 28, 12), G3)
    for i in range(3):
        d.rectangle((31 + i * 3, 11, 32 + i * 3, 13), G3)
    d.rectangle((3, 11, 11, 17), W3); d.line((3, 13, 11, 13), W1)
    d.ellipse((2, 5, 8, 11), G3); d.ellipse((6, 6, 12, 12), G2); dots(d, [(4, 6), (5, 7)], G4)
    d.rectangle((46, 7, 52, 17), B3); d.line((47, 8, 47, 16), B4); d.rectangle((47, 2, 48, 7), W3)
    d.rectangle((50, 3, 51, 7), R1)
    put('station_board', im)


def station_pot(on):
    im, d = new(58, 48)
    d.rectangle((1, 20, 56, 46), B2); d.rectangle((1, 18, 56, 21), P0); d.line((1, 18, 56, 18), P2)
    d.line((1, 22, 56, 22), B3); d.line((1, 45, 56, 45), B1)
    for i in range(5):
        d.ellipse((6 + i * 10, 24, 10 + i * 10, 28), CR2); d.point((8 + i * 10, 25), R1)
    panel(d, 6, 31, 46, 13, P1 if not on else O1, P2 if not on else O3, P0)
    d.line((10, 30, 47, 30), CR1)
    if on:
        for x in range(10, 48, 4):
            d.line((x, 38 + (x // 4) % 3, x, 42), H2)
    # big pot
    d.rectangle((13, 6, 36, 17), R1); d.rectangle((13, 6, 17, 17), R2); d.rectangle((32, 6, 36, 17), R0)
    d.ellipse((12, 3, 37, 8), O2 if on else R0); d.arc((12, 3, 37, 8), 0, 360, R3)
    d.rectangle((9, 8, 12, 10), W1); d.rectangle((37, 8, 40, 10), W1)
    if on:
        dots(d, [(18, 5), (24, 6), (30, 5)], H3); dots(d, [(21, 5), (27, 5)], G3)
    d.rectangle((43, 11, 54, 17), B3); d.line((43, 11, 54, 11), B4); d.line((47, 10, 50, 10), W1)
    put('station_pot' + ('_on' if on else ''), im)


def station_oven(on):
    im, d = new(58, 58)
    d.rectangle((3, 18, 54, 56), R1)
    d.pieslice((3, 2, 54, 40), 180, 360, R1)
    rnd = random.Random(4)
    for y in range(6, 57, 5):
        off = 0 if (y // 5) % 2 else 5
        for x in range(3 - off, 56, 10):
            if x + 9 >= 4 and x + 1 <= 53 and im.getpixel((min(54, max(3, x + 5)), y))[3]:
                c = rnd.choice([R0, R2, R1, '#a65140'])
                d.rectangle((max(4, x + 1), y, min(53, x + 9), y + 3), c)
    m, md = new(58, 58)
    md.rectangle((3, 20, 54, 56), '#fff'); md.pieslice((3, 2, 54, 40), 180, 360, '#fff')
    im = Image.composite(im, Image.new('RGBA', im.size, (0, 0, 0, 0)), m.split()[3]); d = ImageDraw.Draw(im)
    d.pieslice((12, 14, 45, 46), 180, 360, CR1); d.rectangle((12, 30, 45, 41), CR1)
    d.pieslice((15, 17, 42, 44), 180, 360, INK); d.rectangle((15, 30, 42, 40), INK)
    if on:
        d.pieslice((17, 21, 40, 44), 180, 360, O1); d.rectangle((17, 31, 40, 40), O1)
        d.ellipse((20, 26, 37, 44), O2); d.ellipse((24, 31, 33, 44), H2)
        d.rectangle((17, 38, 40, 40), W0)
    else:
        d.rectangle((18, 37, 39, 39), W1); d.line((20, 36, 37, 36), W2)
    d.rectangle((9, 41, 48, 44), W3); d.line((9, 41, 48, 41), W4); d.line((9, 44, 48, 44), W1)
    d.rectangle((15, 48, 25, 54), INK); d.rectangle((32, 48, 42, 54), INK)
    for x in (16, 19, 22, 33, 36, 39):
        d.rectangle((x, 51, x + 1, 54), W2)
    put('station_oven' + ('_on' if on else ''), im)


def chimney():
    im, d = new(20, 60)
    d.rectangle((3, 1, 16, 59), R1)
    for y in range(1, 60, 5):
        d.line((3, y, 16, y), R0)
        d.line((6 if (y // 5) % 2 else 12, y, 6 if (y // 5) % 2 else 12, y + 4), R0)
    d.line((4, 1, 4, 59), R2)
    put('chimney', im)


def display_case():
    im, d = new(134, 40)
    counter_body(d, 1, 18, 132, 21)
    for i in range(6):
        panel(d, 5 + i * 21, 26, 18, 11, W2)
        d.ellipse((12 + i * 21, 29, 15 + i * 21, 32), H2)
    d.rectangle((4, 2, 129, 17), '#8da9a866'); d.rectangle((4, 2, 129, 3), H1); d.line((4, 2, 129, 2), H3)
    d.rectangle((3, 2, 4, 17), H1); d.rectangle((129, 2, 130, 17), H1); d.line((5, 17, 128, 17), CR3)
    for x in (16, 58, 100):
        d.line((x, 14, x + 8, 5), '#fbf0d9aa'); d.line((x + 3, 14, x + 11, 5), '#fbf0d966')
    put('display_case', im)


def table(name, cloth, hi, lo):
    im, d = new(44, 26)
    d.rectangle((19, 13, 24, 22), W1); d.line((19, 13, 19, 22), W2); d.rectangle((13, 22, 30, 24), W1); d.line((13, 22, 30, 22), W2)
    d.ellipse((1, 2, 42, 17), lo); d.ellipse((1, 1, 42, 14), cloth)
    for i in range(4, 40, 6):
        d.point((i, 15), hi); d.point((i + 1, 16), hi)
    d.arc((3, 2, 40, 12), 190, 350, hi)
    put(name, im)


def cushion(name, a, b, c):
    im, d = new(48, 14)
    d.rounded_rectangle((1, 3, 46, 12), 4, a); d.line((5, 3, 42, 3), b); d.line((5, 12, 42, 12), c)
    for x in range(8, 42, 8):
        d.point((x, 7), b); d.point((x + 1, 8), c)
    put(name, im)


def door():
    im, d = new(40, 58)
    d.pieslice((1, 1, 38, 38), 180, 360, W1); d.rectangle((1, 20, 38, 57), W1)
    d.pieslice((4, 4, 35, 35), 180, 360, G2); d.rectangle((4, 20, 35, 57), G2)
    for x in (11, 19, 27):
        d.line((x, 8, x, 57), G1)
    d.line((5, 20, 5, 57), G3)
    d.ellipse((12, 12, 27, 27), W1); d.ellipse((14, 14, 25, 25), H2); d.line((19, 14, 19, 25), W1); d.line((14, 19, 25, 19), W1)
    dots(d, [(16, 16), (17, 16), (16, 17)], CR3)
    d.ellipse((29, 36, 32, 39), H2); d.line((4, 53, 35, 53), G1)
    put('door', im)


def wall_things():
    im, d = new(44, 34)                                    # chalk board
    d.rectangle((1, 1, 42, 32), W2); d.line((1, 1, 42, 1), W4); d.rectangle((4, 4, 39, 29), '#34443c')
    d.line((9, 8, 26, 8), CR2); d.line((9, 9, 20, 9), H2)
    for y in (14, 18, 22, 26):
        d.line((9, y, 14 + (y * 7) % 9, y), B4); d.line((31, y, 34, y), H2)
    d.rectangle((29, 7, 34, 9), O2); d.point((35, 6), G3); d.point((36, 7), G3)
    put('menu_board', im)
    im, d = new(62, 26)                                    # shelf with jars
    d.rectangle((1, 20, 60, 22), W3); d.line((1, 20, 60, 20), W4); d.rectangle((8, 23, 10, 25), W1); d.rectangle((50, 23, 52, 25), W1)
    cols = [(O2, O3), (G3, G4), (R1, R2), (H1, H2), (P2, R3), (G2, G3)]
    for i, (a, b) in enumerate(cols):
        x = 4 + i * 9
        h = 9 + (i * 5) % 4
        d.rectangle((x, 19 - h, x + 6, 19), a); d.line((x, 19 - h, x, 19), b); d.rectangle((x, 17 - h, x + 6, 18 - h), CR2)
        d.rectangle((x + 2, 13, x + 5, 16), CR3)
    put('shelf_jars', im)
    im, d = new(62, 26)                                    # hanging pans
    d.rectangle((1, 1, 60, 3), W2); d.line((1, 1, 60, 1), W4)
    for i, c in enumerate([B2, R1, B3, H1]):
        x = 4 + i * 15
        d.line((x + 4, 3, x + 4, 11), W0); d.ellipse((x, 11, x + 9, 21), c); d.arc((x + 1, 12, x + 8, 20), 120, 260, CR2)
    put('pans', im)
    im, d = new(34, 28)                                    # gallery frame
    d.rectangle((1, 1, 32, 26), H1); d.rectangle((1, 1, 32, 2), H3); d.line((1, 26, 32, 26), H0); d.rectangle((4, 4, 29, 23), CR3); d.rectangle((3, 3, 30, 24), None, H0)
    put('frame', im)
    im, d = new(40, 30)                                    # bunting
    for i, c in enumerate([R1, H2, G3, B3, R3]):
        x = i * 8
        d.polygon([(x, 3), (x + 7, 3), (x + 3, 11)], c); d.line((x, 2, x + 7, 2), W0)
    sprites['bunting'] = im.crop((0, 0, 40, 13))
    im, d = new(24, 20)                                    # pendant lamp
    d.line((11, 0, 11, 8), INK); d.pieslice((2, 6, 21, 25), 180, 360, G2); d.arc((3, 7, 20, 24), 190, 260, G4); d.rectangle((8, 16, 15, 17), H3)
    put('pendant', im)
    im, d = new(52, 40)                                    # big basket of veg
    d.rounded_rectangle((3, 18, 48, 38), 5, W3)
    for y in range(20, 38, 4):
        for x in range(5, 47, 6):
            d.line((x + (y // 4 % 2) * 3, y, x + 2 + (y // 4 % 2) * 3, y), W1)
    d.line((3, 18, 48, 18), W4)
    d.ellipse((5, 7, 18, 20), G3); d.ellipse((14, 5, 25, 18), R1); d.point((17, 8), R3); d.ellipse((30, 6, 46, 19), G2); d.arc((32, 8, 44, 18), 180, 270, G4)
    d.polygon([(22, 17), (27, 3), (31, 17)], O2); d.line((27, 1, 27, 4), G3); d.line((29, 1, 28, 4), G3)
    put('veg_basket', im)
    im, d = new(30, 34)                                    # flour sack
    d.rounded_rectangle((3, 8, 26, 32), 4, CR2); d.rectangle((8, 3, 21, 8), CR1); d.line((8, 8, 21, 8), R1); d.line((4, 12, 4, 29), CR3); d.line((26, 12, 26, 29), CR0)
    d.polygon([(11, 16), (18, 16), (14, 26)], O2); d.line((14, 13, 14, 16), G2); d.point((12, 14), G2); d.point((16, 14), G2)
    put('sack', im)


def hats():
    im, d = new(18, 14)
    d.ellipse((1, 2, 8, 9), CR3); d.ellipse((8, 2, 15, 9), CR3); d.ellipse((4, 1, 12, 8), '#ffffff'); d.rectangle((4, 7, 12, 11), CR3); d.line((4, 11, 12, 11), CR1); d.line((6, 8, 6, 10), CR2)
    put('hat_chef', im)
    im, d = new(22, 11)
    d.ellipse((1, 5, 20, 9), H2); d.pieslice((5, 1, 16, 12), 180, 360, H2); d.line((5, 6, 16, 6), R1); d.line((8, 2, 12, 2), H3)
    put('hat_straw', im)
    im, d = new(15, 10)
    d.polygon([(1, 1), (6, 4), (1, 8)], R1); d.polygon([(13, 1), (8, 4), (13, 8)], R1); d.rectangle((6, 3, 8, 6), R3)
    put('hat_bow', im)
    im, d = new(16, 9)
    d.pieslice((1, 1, 13, 13), 180, 360, B2); d.line((1, 7, 15, 7), B1); d.line((4, 3, 8, 2), B4)
    put('hat_cap', im)
    im, d = new(12, 14)
    d.polygon([(1, 12), (5, 1), (10, 12)], H2); d.line((3, 9, 8, 9), R1); d.line((4, 5, 6, 5), G2); d.point((5, 1), CR3)
    put('hat_party', im)


def bed(name, soil, hi, lo):
    im, d = new(56, 30)
    d.rounded_rectangle((1, 3, 54, 28), 3, W2); d.line((3, 3, 52, 3), W4); d.line((3, 28, 52, 28), W1); d.line((3, 27, 52, 27), W1)
    d.rounded_rectangle((4, 6, 51, 24), 2, soil); d.line((5, 6, 50, 6), lo)
    rnd = random.Random(2)
    for y in (10, 15, 20):
        d.line((7, y, 48, y), lo); d.line((7, y + 1, 48, y + 1), hi)
    for _ in range(26):
        d.point((rnd.randint(6, 49), rnd.randint(8, 23)), rnd.choice([hi, lo]))
    put(name, im)


# ---------- dishes, 22x20 ----------
def plate(d, y=15, c=CR3, lo=CR0):
    d.ellipse((1, y - 3, 20, y + 3), lo); d.ellipse((1, y - 4, 20, y + 2), c); d.arc((3, y - 3, 18, y + 1), 0, 180, CR1)


def bowl(d, c, hi, lo, soup, hi2):
    d.pieslice((2, -1, 19, 18), 0, 180, c); d.rectangle((7, 17, 14, 18), lo)
    d.arc((3, 0, 18, 17), 95, 165, hi)
    d.ellipse((2, 5, 19, 12), hi); d.ellipse((3, 6, 18, 11), soup); d.arc((4, 6, 17, 10), 200, 300, hi2)


def dish(name, fn):
    im, d = new(22, 20)
    fn(d)
    put('dish_' + name, im)


def dishes():
    def salad(d):
        bowl(d, W3, W4, W1, G2, G3)
        for x, y, c in ((3, 3, G3), (9, 2, G3), (13, 4, G2), (6, 5, G4)):
            d.ellipse((x, y, x + 5, y + 5), c)
        d.rectangle((8, 5, 10, 7), O2); d.rectangle((14, 5, 15, 7), O3); d.rectangle((5, 7, 6, 8), R1); d.point((12, 3), G4)
    dish('garden_salad', salad)

    def rolls(d):
        plate(d)
        for x, y in ((3, 7), (9, 8), (14, 7), (6, 2), (11, 2)):
            d.ellipse((x, y, x + 5, y + 5), G2); d.ellipse((x + 1, y + 1, x + 4, y + 4), CR3); d.point((x + 2, y + 2), O2); d.point((x + 3, y + 2), G3)
    dish('cucumber_rolls', rolls)

    def wrap(d):
        plate(d)
        d.polygon([(3, 12), (8, 4), (19, 8), (15, 14)], H3); d.line((4, 12, 15, 14), H1); d.line((9, 5, 18, 8), CR3)
        d.ellipse((3, 5, 9, 12), G2); d.rectangle((5, 7, 7, 8), R1); d.point((6, 10), H2); d.point((5, 6), G4)
        d.line((13, 7, 11, 12), R2)
    dish('veggie_wrap', wrap)

    def rainbow(d):
        bowl(d, B2, B3, B1, CR3, CR3)
        for i, c in enumerate([R1, O2, H2, G3, P2]):
            d.rectangle((4 + i * 3, 5 + (i in (1, 3)), 6 + i * 3, 9), c); d.point((4 + i * 3, 5), CR3)
    dish('rainbow_bowl', rainbow)

    def parfait(d):
        d.polygon([(5, 4), (16, 4), (14, 17), (7, 17)], CR3)
        d.rectangle((6, 7, 15, 9), P2); d.rectangle((7, 12, 14, 14), H1); d.ellipse((5, 1, 16, 6), CR3)
        for x, y in ((7, 1), (11, 0), (13, 3), (9, 3)):
            d.rectangle((x, y, x + 2, y + 2), B1); d.point((x, y), B3)
        d.point((6, 1), G3)
    dish('berry_parfait', parfait)

    def soup(col, hi, bits, c=(R1, R2, R0)):
        def f(d):
            bowl(d, c[0], c[1], c[2], col, hi)
            for (x, y, k) in bits:
                d.rectangle((x, y, x + 1, y), k)
        return f
    dish('carrot_soup', soup(O2, O3, [(7, 8, CR3), (10, 9, CR3), (13, 7, G2), (6, 9, G2), (9, 7, G3)]))
    dish('tomato_soup', soup(R1, R2, [(8, 8, CR3), (11, 8, G2), (12, 9, G3), (6, 8, R3)], (CR2, CR3, CR0)))

    def noodles(d):
        bowl(d, B2, B3, B1, H2, H3)
        for x in range(5, 16, 3):
            d.arc((x, 5, x + 4, 10), 0, 300, CR3)
        d.rectangle((6, 7, 7, 8), O2); d.rectangle((12, 6, 14, 7), G2); d.point((10, 9), G3); d.line((15, 1, 10, 7), W1); d.line((18, 2, 12, 7), W1)
    dish('herb_noodles', noodles)
    dish('green_stew', soup(G2, G3, [(6, 8, G4), (9, 7, O2), (12, 8, G4), (10, 9, CR2), (14, 9, O2)], (W2, W3, W1)))
    dish('pepper_chili', soup(R0, R1, [(6, 8, H2), (9, 7, O2), (12, 8, H2), (10, 9, G3), (14, 7, R3)], (P1, P2, P0)))

    def muffin(d):
        d.polygon([(4, 10), (17, 10), (15, 18), (6, 18)], O1)
        for x in (7, 10, 13):
            d.line((x, 11, x, 17), O3)
        d.ellipse((2, 4, 19, 12), W3); d.ellipse((4, 2, 17, 10), W4); d.ellipse((6, 1, 15, 6), CR3)
        d.polygon([(9, 2), (13, 2), (11, 6)], O2); d.point((10, 0), G2); d.point((12, 0), G2); d.point((11, 1), G2)
    dish('carrot_muffin', muffin)

    def bread(d):
        d.rounded_rectangle((1, 6, 20, 17), 5, W3); d.rounded_rectangle((2, 5, 19, 13), 4, W4)
        for x in (5, 10, 15):
            d.line((x, 6, x + 2, 10), CR3); d.point((x - 1, 8), G2); d.point((x + 2, 12), G2)
        d.line((3, 16, 18, 16), W2)
    dish('parsley_bread', bread)

    def pepper(d):
        plate(d)
        d.rounded_rectangle((4, 5, 17, 15), 4, R1); d.line((5, 8, 5, 12), R2); d.line((9, 9, 9, 14), R0); d.line((13, 9, 13, 14), R0)
        d.ellipse((4, 3, 17, 8), H2); dots(d, [(7, 5), (10, 4), (13, 6)], CR3); dots(d, [(8, 6), (12, 5), (15, 5)], G2)
        d.rectangle((10, 0, 11, 2), G2)
    dish('stuffed_pepper', pepper)

    def tart(d):
        d.ellipse((1, 6, 20, 17), W2); d.ellipse((1, 4, 20, 14), W4); d.ellipse((3, 5, 18, 12), H2)
        for i in range(8):
            a = i * math.pi / 4
            x, y = 10 + 5.5 * math.cos(a), 8 + 2.4 * math.sin(a)
            d.rectangle((x - 1, y - 1, x + 1, y), G2 if i % 2 else G3); d.point((x, y), G4)
        d.rectangle((10, 8, 11, 8), R1)
    dish('zucchini_tart', tart)

    def pie(d):
        d.ellipse((1, 7, 20, 18), B3); d.ellipse((1, 4, 20, 14), W3); d.ellipse((3, 4, 18, 12), P2)
        for x in (5, 9, 13):
            d.line((x, 4, x + 3, 12), W4)
        d.line((4, 7, 17, 7), W4); d.line((4, 10, 17, 10), W4); dots(d, [(3, 5), (8, 4), (15, 5)], H3)
    dish('blueberry_pie', pie)

    def pizza(d):
        d.ellipse((0, 5, 21, 17), W2); d.ellipse((0, 3, 21, 14), W4); d.ellipse((2, 4, 19, 12), H2)
        for x, y, c in ((5, 6, R1), (11, 5, R1), (14, 9, R1), (8, 9, R1)):
            d.ellipse((x, y, x + 2, y + 2), c)
        dots(d, [(8, 7), (12, 8), (5, 9), (16, 7), (10, 11)], G2); dots(d, [(9, 7), (13, 8)], G3)
    dish('garden_pizza', pizza)

    def cake(d):
        d.rectangle((3, 9, 18, 17), CR3); d.rectangle((3, 12, 18, 13), O2); d.rectangle((3, 17, 18, 17), CR0)
        d.ellipse((3, 6, 18, 11), R3)
        for x in (4, 8, 12, 16):
            d.line((x, 10, x, 11 + x % 3), R3)
        for x in (6, 10, 14):
            d.rectangle((x, 3, x + 1, 7), H2 if x != 10 else B3); d.point((x, 1), O2); d.point((x, 2), H3)
    dish('party_cake', cake)


# ---------- pigs ----------
ROWS = [0, 2, 6, 17, 9, 4, 21]  # idle walk eat happy sleep popcorn front


def hue(im, f):
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = (*f(r, g, b), a)
    return im


def lilac(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if s > .25 and .03 < h < .15 and v > .4:
        h, s = .8, s * .28
        v = min(1, v * .92)
    return tuple(int(c * 255) for c in colorsys.hsv_to_rgb(h, s, v))


def choco(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if s > .45 and v > .35:
        s, v = s * .72, v * .6
    return tuple(int(c * 255) for c in colorsys.hsv_to_rgb(h, s, v))


def pigs():
    os.makedirs(OUT + '/pigs', exist_ok=True)
    src = {p: f'assets/sprites/pigs/{p}/adult' for p in ('kuki', 'ned', 'glen', 'james', 'racuch', 'cuy')}
    src.update(olive='assets/sprites/companion_agouti', domino='assets/sprites/companion_black_white', butter='assets/sprites/companion_cream',
               pip='assets/sprites/pigs/cuy/baby', maple='assets/sprites/breeds/peruvian_normal/adult', biscuit='assets/sprites/breeds/teddy_chubby/adult',
               poppy='assets/sprites/breeds/rosette_normal/adult', bean='assets/sprites/pigs/racuch/baby')
    tint = {'poppy': lilac, 'biscuit': choco}
    for k, p in src.items():
        s = Image.open(p + '/spritesheet.png').convert('RGBA')
        o = Image.new('RGBA', (1024, 64 * len(ROWS)), (0, 0, 0, 0))
        for i, r in enumerate(ROWS):
            n = json.load(open(p + '/animations.json'))['animations']
            row = [a for a in n.values() if a['row'] == r][0]
            o.paste(s.crop((0, r * 64, row['frames'] * 64, r * 64 + 64)), (0, i * 64))
        if k in tint:
            o = hue(o, tint[k])
        o.quantize(128, method=Image.Quantize.FASTOCTREE).save(f'{OUT}/pigs/{k}.png', optimize=True)


# ---------- atlas ----------
def icons():
    """App icons: Kuki in a chef hat on a green tile."""
    t = Image.new('RGBA', (64, 64), G2)
    d = ImageDraw.Draw(t)
    for x in range(0, 64, 8):
        d.rectangle([x, 0, x + 3, 63], fill=G3)
    d.rectangle([0, 50, 63, 63], fill=W3)
    d.rectangle([0, 50, 63, 51], fill=W1)
    pig = Image.open(OUT + '/pigs/kuki.png').convert('RGBA').crop((0, 6 * 64, 64, 7 * 64))
    pig = pig.crop(pig.getbbox())
    t.alpha_composite(pig, (32 - pig.width // 2, 56 - pig.height))
    for n in (192, 512):
        t.resize((n, n), Image.NEAREST).convert('RGB').save(f'{OUT}/icon-{n}.png', optimize=True)


def garden_path():
    """Flat flagstones seen from straight above, like the beds. The tile repeats without a seam."""
    size, cell = 48, 12
    rnd = random.Random(11)
    seeds = [((i + .5 + rnd.uniform(-.28, .28)) * cell, (j + .5 + rnd.uniform(-.28, .28)) * cell, rnd.choice((0, 0, 1, 2))) for j in range(4) for i in range(4)]
    tones = (('#c9ad83', '#dcc498', '#a98a63'), ('#bda079', '#d0b68d', '#9d7f5b'), ('#d3b98f', '#e6d0a6', '#b3946b'))
    im = Image.new('RGBA', (size, size))
    for y in range(size):
        for x in range(size):
            near = sorted((math.hypot((x - a + 24) % size - 24, (y - b + 24) % size - 24), (y - b + 24) % size - 24, t) for a, b, t in seeds)
            gap = near[1][0] - near[0][0]
            base, hi, lo = tones[near[0][2]]
            col = '#6f7f45' if gap < 1.5 else (lo if near[0][1] > 0 else hi) if gap < 3.2 else base
            im.putpixel((x, y), ImageColor.getrgb(col) + (255,))
    sprites['path_flat'] = im


def clean_grass(im):
    """The painted path runs away from the viewer; the game lays its own flat one, so grass is put over it."""
    src = im.copy()
    for y in range(GRASS_TOP, im.height):
        for x in range(PATH_X[0], PATH_X[1]):
            im.putpixel((x, y), src.getpixel((x + PATH_X[1] - PATH_X[0] + 3, y)))


def pack():
    h = 'assets/world/house/'
    g = 'assets/world/garden/'
    ext = {n: h + n + '.png' for n in ('armchair bookshelf plant_cactus plant_fern plant_flowers plant_pot plant_trailing hanging_planter rug_heart rug_round_pink rug_stripes '
           'rug_fringed wall_clock lace_curtain curtains_dots window_sun_day window_sun_evening window_sun_morning window_sun_night picture_carrot picture_pig picture_sunset mirror_wavy '
           'sofa_cosy lamp_floor_on lamp_star_on fireplace_on fairy_lights_on candle_on lamp_mushroom_on player_jukebox_on player_gramophone_on lantern_paper_on trim_baseboard lamp_arc_on lamp_lava_on lamp_salt_on '
                                       'lamp_floor lamp_mushroom lamp_star lamp_arc lamp_lava lamp_salt fireplace candle lantern_paper fairy_lights '
                                       'player_turntable player_turntable_on player_portable player_portable_on player_gramophone player_cassette player_cassette_on player_boombox player_boombox_on player_jukebox').split()}
    ext.update({n: g + n + '.png' for n in 'arch_rose bird_bath bush_berry flowerbed_daisy flowerbed_tulip lantern_garden_on lantern_garden torch torch_on brazier brazier_on lamp_oil lamp_oil_on campfire_base campfire_flame pond_small tree_small watering_can grass_tuft_1 grass_tuft_2 path_stone hay_basket'.split()})
    ext.update({n: 'assets/world/farm/' + n + '.png' for n in 'plot_empty plot_watered scarecrow wheelbarrow signpost barn_hay'.split()})
    ext.update({n: 'assets/world/park/' + n + '.png' for n in ('lamp_post', 'lamp_post_on')})
    for p in sorted(glob.glob('assets/records/*_mint.png')):
        r = os.path.basename(p)[:-9]
        ext['rec_' + r] = p
        ext['album_' + r] = f'assets/records/sleeve/{r}.png'
    t = 'assets/world/tiles/'
    for n in ('floor_wood floor_wood_light floor_tiles_checker floor_stone floor_carpet_red floor_playroom_2 floor_pig_james wallpaper_cream wallpaper_lilac wallpaper_mint wallpaper_night wallpaper_peach wallpaper_sky wall_bedroom_4 wall_bedroom_1 wall_bedroom_3 wall_playroom_3 wall_pig_kuki wall_pig_ned wall_pig_james wall_pig_glen wall_pig_racuch '
              'floor_pig_glen floor_playroom_1 floor_playroom_4 floor_fleece floor_grass').split():
        if os.path.exists(t + n + '.png'):
            ext[n] = t + n + '.png'
        else:
            print('missing', n)
    for n, p in ext.items():
        sprites[n] = Image.open(p).convert('RGBA')
    farm = Image.open('assets/world/farm/farm.png').convert('RGBA')
    fr = json.load(open('assets/world/farm/farm.json'))['frames']
    for c in 'romaine_lettuce cucumber kale zucchini bell_pepper carrot cherry_tomato parsley'.split():
        for i, (x, y, w, hh) in enumerate(fr['crop_' + c]):
            sprites[f'crop_{c}_{i}'] = farm.crop((x, y, x + w, y + hh))
    for i, (x, y, w, hh) in enumerate(fr['tree_blueberry']):
        sprites[f'crop_blueberry_{i + 1}'] = farm.crop((x, y + 8, x + w, y + 32))
    sprites['crop_blueberry_0'] = sprites['crop_carrot_0']
    ic = Image.open('assets/icons/icons_16.png').convert('RGBA')
    ids = json.load(open('assets/icons/icons.json'))['icons']
    for n in ('bell_pepper cucumber parsley carrot kale romaine_lettuce zucchini cherry_tomato blueberry onion chocolate clover heart heart_empty star x_star_empty gear padlock check '
              'x_close album_book gamepad palette shop place_garden place_house stall gift sparkle sound_on sound_off m_games order_scroll x_bell x_timer pig_head paint brush undo '
              'x_help trophy cap_coin basket replay back_arrow upgrade_arrow lamp coming x_plus x_star flame seedling sapling x_music_off music_note play pause x_next x_prev x_shuffle x_repeat calendar weather_cloudy weather_rain').split():
        if n in ids:
            sprites['i_' + n] = ic.crop((ids[n] * 16, 0, ids[n] * 16 + 16, 16))
    W = 512
    x = y = rh = 0
    pos = {}
    for n, im in sorted(sprites.items(), key=lambda k: (-k[1].height, k[0])):
        if x + im.width > W:
            x, y, rh = 0, y + rh + 1, 0
        pos[n] = (x, y, im.width, im.height)
        x += im.width + 1
        rh = max(rh, im.height)
    at = Image.new('RGBA', (W, y + rh), (0, 0, 0, 0))
    for n, p in pos.items():
        at.paste(sprites[n], p[:2])
    at.save(OUT + '/atlas.png', optimize=True)
    with open(OUT + '/atlas.js', 'w') as f:
        f.write('// Generated by tools/art/bistro_art.py\nwindow.ATLAS = ' + json.dumps({'w': at.width, 'h': at.height, 's': pos}, separators=(',', ':')) + ';\n')
    for n in ('day', 'evening', 'night', 'morning'):
        im = Image.open(f'assets/world/bg/garden_{n}.png').convert('RGB')
        sky = im.crop((0, 1, im.width, 2))
        im.paste(max(sky.getcolors())[1], (0, 0, im.width, 2))  # a flat row, the game stretches it upwards
        clean_grass(im)
        im.save(f'{OUT}/garden_{n}.png', optimize=True)
    print('atlas', at.size, len(pos))


if __name__ == '__main__':
    sys.modules['bistro_art'] = sys.modules['__main__']      # rooms_art shares this module's sprite list
    import rooms_art
    station_board(); station_pot(False); station_pot(True); station_oven(False); station_oven(True); chimney(); display_case()
    table('table_wood', W3, W4, W1); table('table_cream', CR3, R2, CR1); table('table_mint', G4, CR3, G2)
    cushion('cushion_red', R1, R2, R0); cushion('cushion_green', G2, G3, G1); cushion('cushion_blue', B2, B3, B1)
    bed('bed', '#6f4328', '#85522f', '#56331f'); door(); wall_things(); hats(); dishes(); rooms_art.draw(); garden_path(); pigs(); pack(); icons()
