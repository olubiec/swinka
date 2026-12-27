"""Furniture of the pigs' rooms (web/bistro). Drawn at the scale of a pig (about 46 x 30 px).

bistro_art.py calls draw() before it packs the atlas. Preview: python3 tools/art/rooms_art.py out.png
"""
import random
import sys
from bistro_art import (new, put, dots, panel, sprites, INK, W0, W1, W2, W3, W4, CR0, CR1, CR2, CR3, H0, H1, H2, H3,
                        G0, G1, G2, G3, G4, B1, B2, B3, B4, R0, R1, R2, R3, O1, O2, O3, P0, P1, P2)

# fabric ramps: dark, base, light, highlight
BRICK, MOSS, DUSK = (R0, R1, R2, R3), (G1, G2, G3, G4), (B1, B2, B3, B4)
PLUM, HAY, CREAM = (P0, P1, P2, '#a58a98'), (H0, H1, H2, H3), (CR0, CR1, CR2, CR3)
ROSE = ('#84404f', '#a65a68', '#cf8792', '#edb9bb')
FABRIC = {'': BRICK, '_moss': MOSS, '_dusk': DUSK, '_plum': PLUM}


def soft(d, x0, y0, x1, y1, c, r=4):
    """A stuffed shape: shade below, light above."""
    d.rounded_rectangle((x0, y0, x1, y1), r, c[0])
    d.rounded_rectangle((x0, y0, x1, y1 - 2), r, c[1])
    d.line((x0 + r, y0 + 1, x1 - r, y0 + 1), c[2])
    d.line((x0 + r - 1, y0 + 2, x0 + r + 3, y0 + 2), c[3])


def feet(d, xs, y, h=3):
    for x in xs:
        d.rectangle((x, y, x + 2, y + h - 1), W1)


# ---------- beds ----------
def bed_nest(name, c, inner):
    im, d = new(58, 32)
    d.ellipse((1, 8, 56, 30), c[0]); d.ellipse((1, 6, 56, 27), c[1]); d.arc((2, 7, 55, 26), 185, 300, c[3]); d.arc((2, 8, 55, 27), 185, 300, c[2])
    for i in range(1, 6):                                   # stitched folds
        d.line((5 + i * 8, 22 + (i in (2, 3, 4)) * 2, 6 + i * 8, 27 + (i in (1, 2, 3, 4, 5))), c[0])
    d.ellipse((9, 8, 48, 21), c[0]); d.ellipse((10, 9, 47, 20), inner[1]); d.ellipse((13, 11, 44, 20), inner[2]); d.ellipse((17, 12, 36, 17), inner[3])
    put(name, im)


def bed_wood():
    im, d = new(64, 42)
    d.rounded_rectangle((2, 2, 11, 38), 3, W2); d.line((4, 3, 9, 3), W4); d.line((3, 5, 3, 36), W3); d.line((10, 5, 10, 37), W1)
    d.rounded_rectangle((55, 16, 61, 38), 2, W2); d.line((56, 17, 60, 17), W4); d.line((61, 18, 61, 37), W1)
    d.rectangle((10, 29, 56, 36), W2); d.line((10, 29, 56, 29), W3); d.line((10, 36, 56, 36), W1)
    feet(d, (4, 57), 38)
    d.rounded_rectangle((10, 20, 56, 30), 3, CR2); d.line((12, 20, 54, 20), CR3)
    soft(d, 11, 14, 25, 23, CREAM, 3)
    d.rounded_rectangle((25, 17, 56, 31), 3, R1); d.line((27, 17, 54, 17), R3)
    for i, c in enumerate([H2, G3, R2, B3, H2, R0, G3, CR2]):   # patchwork
        x, y = 27 + (i % 4) * 7, 19 + (i // 4) * 6
        d.rectangle((x, y, x + 5, y + 4), c); d.point((x + 2, y + 2), CR3)
    put('bed_wood', im)


def bed_canopy():
    im, d = new(68, 66)
    for x in (3, 61):
        d.rectangle((x, 6, x + 3, 62), W2); d.line((x, 6, x, 62), W4); d.ellipse((x - 1, 1, x + 4, 6), H2)
    d.rectangle((3, 8, 64, 12), W2); d.line((3, 8, 64, 8), W4)
    for i in range(8):
        d.pieslice((4 + i * 7.5, 8, 11 + i * 7.5, 18), 0, 180, ROSE[2 if i % 2 else 1])
    for x, s in ((7, 1), (60, -1)):                             # tied curtains
        d.polygon([(x, 13), (x + s * 11, 13), (x + s * 3, 35), (x + s * 7, 52), (x, 52)], ROSE[1]); d.line((x + s * 2, 14, x + s * 1, 51), ROSE[2]); d.line((x + s * 6, 14, x + s * 2, 33), ROSE[0])
        d.rectangle((min(x, x + s * 4), 34, max(x, x + s * 4), 36), H2)
    d.rounded_rectangle((7, 44, 60, 56), 3, CR2); d.rounded_rectangle((22, 42, 60, 57), 3, ROSE[1]); d.line((24, 42, 58, 42), ROSE[3])
    for x in range(26, 59, 8):
        d.polygon([(x, 49), (x + 3, 46), (x + 6, 49), (x + 3, 52)], ROSE[2])
    soft(d, 9, 38, 23, 47, CREAM, 3)
    d.rectangle((6, 56, 61, 60), W2); d.line((6, 56, 61, 56), W3)
    put('bed_canopy', im)


def hammock():
    im, d = new(66, 46)
    for x, s in ((4, 1), (59, -1)):
        d.rectangle((x, 4, x + 2, 42), W2); d.line((x, 4, x, 42), W4); d.rectangle((x - 3, 41, x + 5, 43), W1)
    d.line((6, 8, 13, 19), CR1); d.line((60, 8, 53, 19), CR1)
    d.pieslice((9, 4, 57, 37), 0, 180, DUSK[1])
    for i, c in enumerate([CR2, DUSK[2], CR2, DUSK[2], CR2]):
        d.line((15 + i * 9, 21, 19 + i * 7, 34 - abs(i - 2) * 2), c, 2)
    d.ellipse((10, 17, 56, 24), DUSK[0]); d.ellipse((12, 17, 54, 22), DUSK[2])
    put('hammock', im)


# ---------- the one thing that belongs to each pig ----------
def signatures():
    im, d = new(62, 36)                                      # Kuki: a meadow bed of hay and flowers
    d.ellipse((1, 9, 60, 34), H0); d.ellipse((1, 7, 60, 31), H1); d.ellipse((9, 9, 52, 24), H0); d.ellipse((11, 11, 50, 24), H2)
    rnd = random.Random(5)
    for _ in range(46):
        x, y = rnd.randint(4, 54), rnd.randint(11, 29); d.line((x, y, x + rnd.choice((-3, 3, 4)), y - rnd.randint(0, 2)), rnd.choice([H3, H2, H0]))
    for x, y, c in ((7, 22, R3), (15, 28, CR3), (26, 30, B4), (38, 30, R3), (48, 27, CR3), (55, 20, O3), (6, 13, CR3), (54, 12, R3)):
        d.line((x + 1, y + 2, x + 1, y + 4), G2); d.rectangle((x, y - 1, x + 2, y + 1), c); d.point((x - 1, y), c); d.point((x + 3, y), c); d.point((x + 1, y), H1 if c != O3 else R1)
    put('sig_kuki', im)

    im, d = new(62, 48)                                      # Ned: a snack stall of his own size
    for x in (4, 55):
        d.rectangle((x, 9, x + 2, 44), W2); d.line((x, 9, x, 44), W4)
    for i in range(8):
        c = R1 if i % 2 else CR3
        d.rectangle((2 + i * 7, 3, 8 + i * 7, 9), c); d.pieslice((2 + i * 7, 6, 8 + i * 7, 13), 0, 180, c)
    d.line((2, 3, 57, 3), R3)
    d.rectangle((2, 27, 59, 31), W4); d.line((2, 27, 59, 27), CR2); d.rectangle((3, 32, 58, 45), W2)
    for i in range(3):
        panel(d, 5 + i * 18, 33, 16, 11)
    d.ellipse((9, 18, 19, 27), G3); d.ellipse((14, 20, 23, 28), G2); d.point((12, 21), G4)
    d.polygon([(26, 26), (28, 18), (31, 26)], O2); d.line((28, 16, 28, 18), G3); d.polygon([(31, 26), (34, 17), (37, 26)], O2); d.line((34, 15, 34, 18), G3)
    d.ellipse((40, 19, 47, 26), R1); d.point((42, 21), R3); d.ellipse((47, 20, 54, 27), R2); d.point((49, 22), CR3)
    put('sig_ned', im)

    im, d = new(58, 58)                                      # James: a tent to count things in peace
    d.polygon([(28, 5), (3, 54), (54, 54)], B1); d.polygon([(28, 5), (3, 54), (20, 54)], B2); d.polygon([(28, 5), (37, 54), (54, 54)], B2)
    d.line((28, 5, 5, 51), B4); d.line((28, 6, 12, 54), B3)
    for x, y in ((12, 44), (17, 34), (44, 42), (40, 31), (47, 50), (8, 51)):
        d.point((x, y), H3); d.point((x - 1, y), H2); d.point((x + 1, y), H2); d.point((x, y - 1), H2); d.point((x, y + 1), H2)
    d.polygon([(28, 16), (17, 54), (39, 54)], P0); d.polygon([(28, 16), (17, 54), (22, 54)], CR2); d.polygon([(28, 16), (39, 54), (35, 54)], CR1)
    d.rectangle((22, 50, 35, 54), H1); d.line((22, 50, 35, 50), H2)
    d.line((26, 1, 29, 8), W3); d.line((31, 1, 27, 8), W3); d.ellipse((26, 23, 30, 28), H2); d.point((28, 25), CR3)
    put('sig_james', im)

    im, d = new(62, 40)                                      # Glen: a knitted basket with yarn
    d.ellipse((3, 13, 58, 38), ROSE[0]); d.rounded_rectangle((3, 14, 58, 34), 9, ROSE[1]); d.ellipse((3, 8, 58, 24), ROSE[2]); d.ellipse((8, 11, 53, 22), CR1); d.ellipse((11, 12, 50, 21), CR3)
    for y in (24, 28, 32):
        for x in range(8 - (y // 4 % 2) * 2, 54, 5):
            d.line((x, y, x + 1, y + 2), ROSE[3]); d.line((x + 2, y + 2, x + 3, y), ROSE[0])
    d.ellipse((46, 24, 58, 36), H1); d.arc((47, 25, 57, 35), 180, 300, H3); d.arc((44, 27, 55, 40), 270, 20, H0); d.line((49, 33, 55, 27), H0); d.line((57, 22, 49, 31), CR3)
    put('sig_glen', im)

    im, d = new(62, 28)                                      # Racuch: a hop pad
    feet(d, (7, 29, 51), 20, 6)
    d.ellipse((1, 5, 60, 24), H0); d.ellipse((1, 3, 60, 21), H2); d.arc((2, 4, 59, 20), 180, 330, H3)
    d.ellipse((8, 6, 53, 18), P0); d.ellipse((9, 7, 52, 18), B1); d.ellipse((13, 8, 48, 16), B2)
    for x, y, a, b in ((30, 9, 0, 1),):
        d.polygon([(30, 8), (33, 11), (38, 11), (34, 13), (36, 16), (30, 14), (24, 16), (26, 13), (22, 11), (27, 11)], H3)
    put('sig_racuch', im)


# ---------- seats ----------
def sofa(name, c):
    im, d = new(66, 40)
    feet(d, (8, 55), 35, 4)
    soft(d, 6, 3, 32, 26, c, 6); soft(d, 33, 3, 59, 26, c, 6)
    for x in (14, 24, 41, 51):
        d.point((x, 12), c[0]); d.point((x, 11), c[2])
    d.rectangle((8, 28, 57, 35), c[0]); soft(d, 9, 20, 32, 30, c, 3); soft(d, 33, 20, 56, 30, c, 3)
    soft(d, 1, 15, 10, 36, c, 4); soft(d, 55, 15, 64, 36, c, 4)
    d.polygon([(40, 12), (50, 14), (48, 23), (39, 21)], CR2 if c is not HAY else R1); d.line((40, 12, 50, 14), CR3)
    put(name, im)


def armchair(name, c):
    im, d = new(44, 40)
    feet(d, (6, 35), 35, 4)
    soft(d, 6, 2, 37, 28, c, 9)
    for x, y in ((16, 9), (26, 9), (21, 14)):
        d.point((x, y), c[0]); d.point((x, y - 1), c[2])
    d.rectangle((8, 28, 35, 35), c[0]); soft(d, 9, 20, 34, 30, c, 3)
    soft(d, 1, 15, 10, 36, c, 4); soft(d, 33, 15, 42, 36, c, 4)
    put(name, im)


def small_seats():
    im, d = new(30, 20)
    soft(d, 1, 3, 28, 18, HAY, 7); d.line((4, 11, 25, 11), H0); d.line((14, 4, 14, 10), H0); d.point((14, 3), R1)
    put('pouf', im)
    im, d = new(62, 34)                                      # little wooden bridge
    d.arc((2, 6, 59, 60), 180, 360, W1, 9); d.arc((2, 5, 59, 59), 180, 360, W3, 5); d.arc((2, 5, 59, 59), 195, 345, W4, 1)
    im = im.crop((0, 0, 62, 34)); from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    for x, y in ((8, 17), (15, 11), (23, 8), (31, 7), (39, 8), (47, 11), (54, 17)):
        d.line((x, y, x + (x - 31) // 9, y + 5), W1)
    put('bridge', im)


# ---------- tables and shelves ----------
def storage():
    im, d = new(48, 26)                                      # low table
    d.ellipse((1, 4, 46, 15), W1); d.ellipse((1, 2, 46, 12), W3); d.arc((2, 3, 45, 11), 180, 320, W4); d.line((14, 7, 24, 7), W2); d.line((26, 9, 34, 9), W2)
    d.rectangle((8, 13, 10, 23), W2); d.rectangle((37, 13, 39, 23), W2); d.rectangle((22, 15, 25, 24), W2); d.line((8, 13, 8, 23), W3); d.line((22, 15, 22, 24), W3)
    put('table_low', im)
    im, d = new(24, 26)                                      # side table
    d.ellipse((1, 2, 22, 10), W1); d.ellipse((1, 1, 22, 8), W3); d.arc((2, 2, 21, 7), 180, 320, W4)
    d.rectangle((10, 10, 13, 22), W2); d.line((10, 10, 10, 22), W3); d.polygon([(5, 24), (11, 19), (18, 24)], W2)
    put('table_side', im)
    im, d = new(46, 38)                                      # dresser
    d.rectangle((1, 2, 44, 7), W4); d.line((1, 2, 44, 2), CR2); d.line((1, 7, 44, 7), W1); d.rectangle((3, 8, 42, 33), W2); feet(d, (4, 39), 34)
    for y in (9, 21):
        for x in (4, 24):
            panel(d, x, y, 18, 11, W3, W4, W2); d.rectangle((x + 8, y + 5, x + 10, y + 6), H2)
    put('dresser', im)
    im, d = new(46, 66)                                      # tall bookshelf
    d.rectangle((1, 2, 44, 63), W1); d.rectangle((1, 2, 44, 5), W3); d.line((1, 2, 44, 2), W4); d.rectangle((1, 6, 3, 63), W3); d.rectangle((42, 6, 44, 63), W2)
    rnd = random.Random(11)
    for r in range(4):
        y = 7 + r * 14
        d.rectangle((4, y, 41, y + 11), P0); d.rectangle((1, y + 12, 44, y + 13), W3); d.line((4, y + 12, 41, y + 12), W4)
        x = 5
        while x < 38:
            w, h = rnd.choice((2, 3, 3, 4)), rnd.randint(7, 10)
            if rnd.random() < .16:
                x += 4; continue
            c = rnd.choice([R1, R2, G2, G3, B2, B3, H1, CR1, P2, O1]); d.rectangle((x, y + 12 - h, x + w - 1, y + 11), c); d.point((x, y + 14 - h), CR3); x += w
    d.rectangle((30, 40, 40, 46), P0); d.ellipse((31, 38, 39, 46), H1); d.point((33, 40), H3)      # a globe
    put('shelf_tall', im)
    im, d = new(40, 28)                                      # toy chest
    d.rounded_rectangle((1, 2, 38, 25), 3, B2); d.rectangle((1, 10, 38, 11), B1); d.line((3, 3, 36, 3), B4); d.rectangle((3, 12, 36, 24), B3); d.line((3, 24, 36, 24), B2)
    d.polygon([(10, 21), (13, 14), (16, 21)], O2); d.ellipse((22, 14, 29, 21), R1); d.point((24, 16), R3); d.rectangle((18, 9, 21, 13), H2)
    put('toy_chest', im)


# ---------- food, bath, play ----------
def daily():
    im, d = new(44, 40)                                      # hay rack
    for x in (3, 38):
        d.rectangle((x, 6, x + 2, 37), W2); d.line((x, 6, x, 37), W4)
    rnd = random.Random(8)
    d.polygon([(6, 8), (37, 8), (33, 30), (10, 30)], H1)
    for _ in range(60):
        x, y = rnd.randint(8, 34), rnd.randint(4, 28); d.line((x, y, x + rnd.randint(-4, 4), y - rnd.randint(1, 5)), rnd.choice([H3, H2, H0, G3]))
    for x in range(9, 37, 5):
        d.line((x, 10, 21 + (x - 21) * .7, 30), W1)
    d.rectangle((3, 9, 40, 11), W3); d.line((3, 9, 40, 9), W4); d.rectangle((3, 30, 40, 33), W3); d.line((3, 30, 40, 30), W4)
    put('hay_rack', im)
    im, d = new(24, 14)                                      # bowl of vegetables
    d.ellipse((2, 1, 9, 8), G3); d.ellipse((8, 0, 15, 8), O2); d.ellipse((14, 1, 20, 8), R1); d.point((10, 2), O3); d.point((4, 3), G4)
    d.pieslice((1, -5, 22, 13), 0, 180, B3); d.line((2, 5, 21, 5), B4); d.line((6, 11, 17, 11), B2)
    put('bowl', im)
    im, d = new(58, 36)                                      # bath tub
    feet(d, (10, 45), 31, 4)
    d.pieslice((3, -14, 54, 33), 0, 180, CR2); d.arc((4, -13, 53, 32), 100, 170, CR3, 2); d.arc((4, -13, 53, 32), 10, 70, CR1, 2)
    d.rounded_rectangle((1, 8, 56, 13), 2, CR3); d.line((3, 13, 54, 13), CR1)
    for x, y, r in ((8, 4, 4), (15, 2, 5), (24, 4, 4), (32, 1, 5), (41, 3, 5), (49, 5, 3)):
        d.ellipse((x - r, y - r + 5, x + r, y + r + 5), '#eef6f3'); d.arc((x - r, y - r + 5, x + r, y + r + 5), 180, 280, '#ffffff'); d.arc((x - r, y - r + 5, x + r, y + r + 5), 0, 100, B4)
    d.rounded_rectangle((1, 9, 56, 13), 2, CR3); d.line((3, 13, 54, 13), CR1)
    d.ellipse((24, 18, 32, 24), H2); d.point((31, 20), INK); d.polygon([(32, 21), (35, 22), (32, 23)], O2)
    put('bath', im)
    im, d = new(60, 56)                                      # wooden house
    d.rectangle((6, 24, 53, 52), W3)
    for y in range(28, 53, 6):
        d.line((6, y, 53, y), W2)
    d.rectangle((6, 24, 9, 52), W2); d.rectangle((50, 24, 53, 52), W1)
    d.polygon([(29, 2), (1, 26), (58, 26)], R1); d.polygon([(29, 2), (1, 26), (8, 26), (30, 8)], R2)
    for y in range(9, 26, 5):
        w = int((y - 2) * 1.12)
        d.line((30 - w, y, 29 + w, y), R0)
    d.line((1, 27, 58, 27), W0)
    d.pieslice((18, 31, 41, 60), 180, 360, P0); d.rectangle((18, 45, 41, 52), P0); d.arc((17, 30, 42, 60), 180, 360, W4, 2)
    d.rectangle((20, 49, 39, 52), H1); d.line((20, 49, 39, 49), H3)
    d.ellipse((25, 14, 33, 22), CR3); d.polygon([(26, 17), (29, 21), (32, 17), (30, 16), (29, 17), (28, 16)], R1)
    put('house', im)
    im, d = new(70, 32)                                      # tunnel
    d.rounded_rectangle((8, 2, 61, 30), 11, G2); d.line((16, 3, 56, 3), G4); d.line((14, 5, 58, 5), G3); d.rectangle((14, 27, 58, 30), G1)
    for x in range(20, 52, 8):
        d.arc((x, 2, x + 12, 30), 270, 90, G1); d.arc((x + 1, 2, x + 13, 30), 270, 330, G4)
    d.ellipse((50, 2, 67, 30), G3); d.ellipse((53, 5, 65, 29), P0); d.arc((50, 2, 67, 30), 200, 320, G4)
    for x, y in ((14, 14), (28, 20), (24, 9), (40, 14)):
        d.rectangle((x, y, x + 2, y + 2), CR3); d.point((x + 1, y + 1), H1)
    put('tunnel', im)
    for n, c in (('ball', BRICK), ('ball_yarn', DUSK)):
        im, d = new(16, 16)
        d.ellipse((1, 1, 14, 14), c[1]); d.arc((1, 1, 14, 14), 0, 130, c[0], 2); d.ellipse((4, 3, 6, 5), c[3])
        if n == 'ball':
            d.arc((-6, 1, 9, 14), 290, 70, CR3, 2); d.arc((8, 1, 22, 14), 120, 240, H2, 2)
        else:
            d.arc((2, -4, 16, 9), 60, 180, c[3]); d.arc((0, 5, 12, 18), 240, 360, c[2]); d.arc((4, 2, 18, 14), 130, 220, c[0])
        put(n, im)
    im, d = new(18, 18)                                      # hay ball
    d.ellipse((1, 1, 16, 16), H1)
    for i in range(4):
        d.arc((-4 + i * 4, 1, 10 + i * 4, 16), 280, 80, H0 if i % 2 else H3)
    for y in (5, 10):
        d.arc((1, y - 5, 16, y + 4), 20, 160, H0)
    put('ball_hay', im)
    im, d = new(20, 24)                                      # carrot plush
    d.polygon([(4, 9), (15, 9), (10, 23)], O2); d.ellipse((3, 6, 16, 15), O2); d.line((5, 8, 8, 7), O3); d.line((6, 16, 9, 16), O1); d.line((9, 19, 12, 19), O1)
    d.ellipse((5, 0, 9, 7), G3); d.ellipse((10, 0, 14, 7), G2); d.point((7, 10), INK); d.point((12, 10), INK); d.point((9, 12), R0); d.point((10, 12), R0); d.point((5, 12), R3); d.point((14, 12), R3)
    put('plush', im)
    im, d = new(18, 12)                                      # a pile of books
    for i, (c, x, w) in enumerate(((G2, 1, 15), (R1, 3, 13), (H1, 2, 12))):
        d.rectangle((x, 8 - i * 3, x + w, 10 - i * 3), c); d.line((x + 1, 8 - i * 3 + 1, x + 3, 9 - i * 3), CR3)
    put('books', im)


# ---------- plants, mirror ----------
def plants():
    im, d = new(36, 52)                                      # monstera
    d.polygon([(11, 38), (25, 38), (23, 50), (13, 50)], R1); d.rectangle((10, 36, 26, 39), R2); d.line((10, 36, 26, 36), R3); d.line((23, 41, 22, 49), R0)
    for x0, y0, x1, y1 in ((18, 37, 8, 20), (18, 37, 27, 17), (18, 37, 18, 9), (18, 37, 5, 30), (18, 37, 31, 29)):
        d.line((x0, y0, x1, y1), G1)
    for x, y, r, c in ((5, 29, 5, G1), (30, 28, 5, G1), (8, 18, 7, G2), (27, 15, 7, G2), (18, 8, 7, G3), (18, 24, 5, G3)):
        d.ellipse((x - r, y - r + 1, x + r, y + r - 1), c); d.line((x - r + 2, y, x + r - 1, y), G4 if c == G3 else G3); d.line((x - 2, y - r + 1, x - 1, y - 2), G0); d.line((x + 3, y - r + 2, x + 2, y - 2), G0); d.line((x + 1, y + 2, x + 2, y + r - 1), G0)
    put('plant_big', im)
    im, d = new(34, 46)                                      # little lemon tree
    d.rectangle((15, 24, 17, 36), W2); d.ellipse((2, 2, 31, 27), G1); d.ellipse((3, 1, 28, 23), G2); d.ellipse((6, 3, 21, 15), G3); d.line((9, 5, 14, 4), G4)
    for x, y in ((8, 17), (15, 9), (23, 7), (24, 18), (16, 21)):
        d.ellipse((x, y, x + 4, y + 4), H2); d.point((x + 1, y + 1), CR3)
    d.polygon([(8, 35), (25, 35), (23, 44), (10, 44)], B2); d.line((8, 35, 25, 35), B4); d.line((23, 37, 22, 43), B1)
    put('plant_lemon', im)
    im, d = new(28, 48)                                      # standing mirror
    d.ellipse((2, 1, 25, 38), W2); d.arc((2, 1, 25, 38), 180, 300, W4); d.ellipse((5, 4, 22, 35), B3); d.polygon([(8, 22), (17, 7), (20, 10), (9, 28)], B4); d.line((12, 28, 19, 16), CR3)
    d.rectangle((12, 38, 15, 42), W2); d.polygon([(4, 46), (12, 41), (15, 41), (23, 46)], W2); d.line((12, 41, 15, 41), W4)
    put('mirror', im)


# ---------- on the wall ----------
def wall():
    im, d = new(48, 28)                                      # shelf with treasures
    d.rectangle((1, 19, 46, 22), W3); d.line((1, 19, 46, 19), W4); d.line((1, 22, 46, 22), W1); d.polygon([(7, 23), (11, 23), (7, 27)], W2); d.polygon([(40, 23), (36, 23), (40, 27)], W2)
    d.rectangle((4, 9, 6, 18), R1); d.rectangle((7, 11, 9, 18), H1); d.rectangle((10, 8, 13, 18), G2); d.line((4, 11, 6, 11), CR3); d.line((10, 10, 13, 10), G4)
    d.rectangle((18, 13, 24, 18), CR2); d.line((18, 13, 24, 13), R1); d.ellipse((17, 6, 21, 12), G3); d.ellipse((21, 5, 25, 11), G2); d.line((21, 9, 21, 13), G1)
    d.ellipse((30, 9, 37, 18), B3); d.arc((31, 10, 36, 17), 180, 290, B4); d.rectangle((32, 7, 35, 9), B2); d.polygon([(40, 18), (43, 11), (45, 18)], O2); d.line((43, 9, 43, 12), G3)
    put('shelf_wall', im)
    for n, c in (('garland', (R1, H2, G3, B3, R3)), ('garland_leaf', None)):
        im, d = new(60, 18)
        for x in range(60):
            y = int(2 + 7 * (1 - ((x - 29.5) / 29.5) ** 2)); d.point((x, y), W0 if c else G1)
        for i in range(7):
            x = 3 + i * 8; y = int(3 + 7 * (1 - ((x + 3 - 29.5) / 29.5) ** 2))
            if c:
                k = c[i % 5]; d.polygon([(x, y), (x + 6, y), (x + 3, y + 7)], k); d.line((x, y, x + 6, y), CR3)
            else:
                d.ellipse((x, y - 1, x + 3, y + 5), G3); d.ellipse((x + 3, y - 2, x + 6, y + 3), G2); d.point((x + 1, y + 1), G4)
                if i % 2:
                    d.rectangle((x + 2, y + 2, x + 4, y + 4), R3)
        put(n, im, bool(c))
    im, d = new(14, 34)                                      # water bottle
    d.rounded_rectangle((2, 4, 11, 23), 2, B4); d.rectangle((3, 11, 10, 22), B3); d.line((4, 6, 4, 20), CR3); d.rectangle((3, 1, 10, 4), R1); d.rectangle((1, 14, 12, 15), W2); d.rectangle((5, 24, 8, 26), CR0); d.line((7, 27, 8, 31), CR1)
    put('water', im)
    im, d = new(40, 34)                                      # empty big frame for a crystal picture
    d.rectangle((1, 1, 38, 32), W2); d.line((1, 1, 38, 1), W4); d.line((1, 1, 1, 32), W3); d.line((1, 32, 38, 32), W1); d.rectangle((4, 4, 35, 29), W0); d.rectangle((5, 5, 34, 28), CR2)
    put('frame_big', im)
    im, d = new(36, 40)                                      # round window
    d.ellipse((1, 2, 34, 37), W2); d.arc((1, 2, 34, 37), 180, 320, W4); d.arc((2, 3, 33, 36), 0, 120, W1, 2); d.ellipse((5, 6, 30, 33), W0)
    d.ellipse((6, 7, 29, 32), (0, 0, 0, 0)); d.line((17, 7, 17, 32), W2); d.line((18, 7, 18, 32), W1); d.line((6, 19, 29, 19), W2); d.line((6, 20, 29, 20), W1)
    sprites['window_round'] = im                              # no outline: the sky shows through the panes


# ---------- rugs ----------
def rugs():
    for n, c in (('rug_oval', BRICK), ('rug_oval_moss', MOSS), ('rug_oval_dusk', DUSK)):
        im, d = new(86, 36)
        d.ellipse((1, 1, 84, 34), c[1]); d.ellipse((5, 3, 80, 32), CR2); d.ellipse((9, 5, 76, 30), c[1]); d.ellipse((17, 8, 68, 27), c[2]); d.ellipse((26, 11, 59, 24), CR2); d.ellipse((33, 14, 52, 21), c[1])
        put(n, im)
    im, d = new(96, 38)
    for x in range(2, 95, 3):
        d.line((x, 1, x, 36), CR1)
    d.rectangle((1, 4, 94, 33), ROSE[1]); d.rectangle((3, 6, 92, 31), ROSE[2]); d.rectangle((6, 8, 89, 29), ROSE[1])
    for i in range(5):
        x, y = 13 + i * 17, 18
        d.ellipse((x - 5, y - 6, x, y), R3); d.ellipse((x, y - 6, x + 5, y), R3); d.polygon([(x - 5, y - 2), (x + 5, y - 2), (x, y + 6)], R3)
    put('rug_love', im)
    im, d = new(96, 34)
    for i, c in enumerate([H1, CR2, G3, CR2, O2, CR2, B3, CR2, H1, CR2, R2]):
        d.rectangle((2 + i * 8, 2, 9 + i * 8, 31), c); d.line((2 + i * 8, 2, 2 + i * 8, 31), CR3 if c != CR2 else CR1)
    im = im.crop((0, 0, 91, 34)); put('rug_long', im)
    im, d = new(70, 34)
    for x, y, c in ((16, 10, G3), (54, 10, G3), (16, 23, G2), (54, 23, G2), (35, 7, G3), (35, 26, G2)):
        d.ellipse((x - 15, y - 7, x + 15, y + 7), c)
    d.ellipse((20, 9, 50, 25), H2); d.ellipse((24, 11, 46, 23), H3)
    put('rug_flower', im)


def icon():
    im, d = new(16, 16)
    d.rectangle((1, 4, 2, 13), W1); d.rectangle((13, 8, 14, 13), W1); d.rectangle((3, 9, 12, 11), R1); d.line((3, 9, 12, 9), R3); d.rectangle((3, 6, 6, 8), CR3); d.rectangle((2, 11, 13, 12), W3)
    put('i_bed', im)


def draw():
    bed_nest('bed_nest', BRICK, CREAM); bed_nest('bed_nest_moss', MOSS, CREAM); bed_nest('bed_nest_dusk', DUSK, CREAM)
    bed_wood(); bed_canopy(); hammock(); signatures()
    for s, c in FABRIC.items():
        sofa('sofa' + s, c); armchair('chair' + s, c)
    small_seats(); storage(); daily(); plants(); wall(); rugs(); icon()


if __name__ == '__main__':
    from PIL import Image, ImageDraw
    draw()
    o = Image.new('RGB', (1500, 1500), '#b98c60'); x = y = 6; rh = 0; dr = ImageDraw.Draw(o)
    pig = Image.open('web/bistro/assets/pigs/kuki.png').convert('RGBA').crop((0, 0, 64, 64))
    for n, im in [('pig', pig)] + list(sprites.items()):
        im = im.resize((im.width * 3, im.height * 3), 0)
        if x + im.width > 1494:
            x, y, rh = 6, y + rh + 14, 0
        o.paste(im, (x, y), im); dr.text((x, y + im.height), n, fill='black'); x += max(im.width, len(n) * 6) + 8; rh = max(rh, im.height)
    o.crop((0, 0, 1500, min(1500, y + rh + 16))).save(sys.argv[1])
