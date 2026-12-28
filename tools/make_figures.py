#!/usr/bin/env python3
"""
Draws the dream-parade cast for leahmiller.land and writes figures.js.

Everything is authored in greyscale: white is the silhouette, mid-greys are
interior detail. dream.js tints each sprite per depth, so multiplying a grey
keeps the detail readable at any tint.

Run:  python3 tools/make_figures.py
"""

import math

# ── seeded jitter, so regenerating gives the identical cast ────────────
_seed = 20261227


def rnd():
    global _seed
    _seed = (_seed * 1664525 + 1013904223) % 4294967296
    return _seed / 4294967296


def jit(a):
    return (rnd() - 0.5) * 2 * a


def f(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


# ── curve helpers ──────────────────────────────────────────────────────

def catmull(points, closed=True, tension=1.0):
    """Catmull-Rom through points -> cubic bezier path data."""
    n = len(points)
    if closed:
        idx = lambda i: points[i % n]
    else:
        idx = lambda i: points[min(max(i, 0), n - 1)]

    d = [f"M{f(points[0][0])},{f(points[0][1])}"]
    last = n if closed else n - 1
    for i in range(last):
        p0, p1, p2, p3 = idx(i - 1), idx(i), idx(i + 1), idx(i + 2)
        c1 = (p1[0] + (p2[0] - p0[0]) / 6 * tension,
              p1[1] + (p2[1] - p0[1]) / 6 * tension)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6 * tension,
              p2[1] - (p3[1] - p1[1]) / 6 * tension)
        d.append(f"C{f(c1[0])},{f(c1[1])} {f(c2[0])},{f(c2[1])} {f(p2[0])},{f(p2[1])}")
    if closed:
        d.append("Z")
    return "".join(d)


def blob(cx, cy, rx, ry, n=10, wobble=0.06, rot=0.0):
    """A soft, slightly imperfect ellipse."""
    pts = []
    for i in range(n):
        a = rot + 2 * math.pi * i / n
        k = 1 + jit(wobble)
        pts.append((cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k))
    return catmull(pts)


def fluffy(cx, cy, rx, ry, bumps=11, amp=0.14, rot=0.0):
    """A scalloped blob — curly fur, cloud, foliage."""
    pts = []
    steps = bumps * 2
    for i in range(steps):
        a = rot + 2 * math.pi * i / steps
        k = (1 + amp if i % 2 == 0 else 1 - amp * 0.35) * (1 + jit(0.045))
        pts.append((cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k))
    return catmull(pts, tension=1.15)


def taper(x1, y1, x2, y2, w1, w2):
    """A tapered limb from (x1,y1) to (x2,y2)."""
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L, dx / L
    return (f"M{f(x1 + nx * w1)},{f(y1 + ny * w1)}"
            f"L{f(x2 + nx * w2)},{f(y2 + ny * w2)}"
            f"L{f(x2 - nx * w2)},{f(y2 - ny * w2)}"
            f"L{f(x1 - nx * w1)},{f(y1 - ny * w1)}Z")


def leaf(x, y, ang, length, width, curl=0.35):
    """A tapered frond / feather / fin."""
    ca, sa = math.cos(ang), math.sin(ang)
    px, py = -sa, ca
    pts = []
    for t in (0.0, 0.25, 0.55, 0.8, 1.0):
        w = math.sin(math.pi * t) ** 0.7 * width
        bend = curl * length * t * t
        bx = x + ca * length * t + px * bend
        by = y + sa * length * t + py * bend
        pts.append((bx + px * w, by + py * w))
    for t in (1.0, 0.8, 0.55, 0.25, 0.0):
        w = math.sin(math.pi * t) ** 0.7 * width
        bend = curl * length * t * t
        bx = x + ca * length * t + px * bend
        by = y + sa * length * t + py * bend
        pts.append((bx - px * w, by - py * w))
    return catmull(pts, tension=0.9)


def P(d, fill="#fff", op=None):
    o = f' opacity="{op}"' if op is not None else ""
    return f'<path d="{d}" fill="{fill}"{o}/>'


def C(cx, cy, r, fill="#fff", op=None):
    o = f' opacity="{op}"' if op is not None else ""
    return f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="{fill}"{o}/>'


INK = "#8a8a8a"   # interior detail
SOFT = "#c4c4c4"  # softer detail


# ── the cast ───────────────────────────────────────────────────────────

def giraffe():
    s = []
    s.append(P(blob(58, 94, 33, 21, 11, 0.05)))                       # barrel
    s.append(P(taper(42, 102, 35, 152, 6.5, 3.5)))                    # legs
    s.append(P(taper(56, 106, 53, 152, 6, 3.2)))
    s.append(P(taper(72, 104, 77, 150, 6, 3.2)))
    s.append(P(taper(84, 98, 92, 146, 6.5, 3.5)))
    s.append(P(taper(78, 84, 118, 30, 13, 8)))                        # neck
    s.append(P(catmull([(112, 34), (120, 20), (136, 13), (148, 18),   # head
                        (146, 28), (132, 35), (119, 38)])))
    s.append(P(taper(122, 17, 119, 3, 2.2, 1.6)))                     # ossicones
    s.append(C(118.5, 2.5, 3))
    s.append(P(taper(132, 14, 132, 1, 2.2, 1.6)))
    s.append(C(132, 1, 3))
    s.append(P(catmull([(112, 26), (104, 18), (112, 20)], tension=1.2)))  # ear
    s.append(P(taper(28, 86, 20, 118, 3.4, 1.8)))                     # tail
    s.append(C(20, 121, 4.5))
    for cx, cy, r in ((44, 86, 6.5), (60, 94, 7.5), (74, 86, 6),
                      (52, 104, 5.5), (72, 104, 5), (88, 92, 5),
                      (96, 60, 4.2), (104, 46, 3.8), (112, 36, 3.2)):
        s.append(C(cx + jit(1.5), cy + jit(1.5), r, INK, 0.5))        # spots
    s.append(C(136, 22, 2.4, "#444"))                                 # eye
    return 165, 160, s


def winged_piano():
    """Grand piano in plan view — straight spine, bent side, curved tail —
    with a feathered wing fanning off each long edge."""
    s = []
    fan = ((-0.32, 58, 8.5), (-0.14, 72, 9.5), (0.02, 79, 9.5),
           (0.20, 73, 8.5), (0.38, 59, 7))
    for ang, ln, w in fan:                                            # upper wing
        s.append(P(leaf(106, 62, -2.30 + ang, ln, w, 0.26), SOFT, 0.7))
    for ang, ln, w in fan:                                            # lower wing
        s.append(P(leaf(106, 130, 2.30 - ang, ln, w, -0.26), SOFT, 0.7))

    s.append(P("M46,60L150,60C172,66 181,84 171,102"
               "C158,124 120,132 82,132L46,132Z"))                    # case
    s.append(P("M56,69L143,69C159,75 166,88 158,100"
               "C147,117 117,123 85,123L56,123Z", INK, 0.26))         # open lid
    s.append(P("M22,66L46,66L46,126L22,126Z"))                        # keyboard
    for i in range(9):
        y = 70 + i * 6.3
        s.append(P(f"M22,{f(y)}L35,{f(y)}L35,{f(y + 3.1)}L22,{f(y + 3.1)}Z", "#3a3a3a"))
    s.append(P(taper(66, 78, 150, 92, 1.6, 1.2), INK, 0.4))           # strings
    s.append(P(taper(66, 92, 146, 104, 1.6, 1.2), INK, 0.32))
    for cx, cy in ((52, 64), (52, 128), (168, 98)):
        s.append(C(cx, cy, 4, SOFT, 0.8))                             # castors
    return 204, 194, s


def labradoodle():
    s = []
    s.append(P(taper(66, 104, 62, 134, 7, 5)))                        # legs
    s.append(P(taper(84, 106, 84, 134, 7, 5)))
    s.append(P(taper(108, 102, 114, 132, 7, 5)))
    s.append(P(fluffy(96, 84, 36, 28, 12, 0.13)))                     # body
    s.append(P(fluffy(126, 62, 11, 16, 8, 0.2, 0.6)))                 # curly tail
    s.append(P(fluffy(46, 52, 26, 24, 10, 0.15)))                     # head
    s.append(P(fluffy(18, 62, 12, 20, 8, 0.19, 0.3)))                 # ears
    s.append(P(fluffy(70, 58, 11, 18, 8, 0.19, -0.3)))
    s.append(P(fluffy(38, 72, 15, 11, 8, 0.11)))                      # muzzle
    s.append(C(27, 70, 4.4, "#3a3a3a"))                               # nose
    s.append(C(40, 48, 2.8, "#3a3a3a"))                               # eyes
    s.append(C(58, 50, 2.8, "#3a3a3a"))
    s.append(P(catmull([(30, 80), (38, 84), (46, 80)], closed=False), "none"))
    return 150, 142, s


def whale():
    s = []
    s.append(P(catmull([(10, 44), (16, 24), (44, 13), (86, 11), (126, 20),
                        (152, 36), (159, 50), (130, 65), (90, 73),
                        (48, 73), (16, 62)])))                        # body
    s.append(P("M150,48C166,30 184,21 196,22C187,33 179,42 173,50"
               "C179,58 187,67 196,78C184,80 166,68 150,53Z"))        # flukes
    s.append(P(catmull([(116, 16), (126, 1), (136, 18)], tension=1.1)))   # dorsal
    s.append(P(catmull([(52, 64), (60, 84), (80, 93), (74, 76), (66, 62)]),
               op="0.88"))                                            # pectoral
    s.append(P(catmull([(10, 50), (30, 58), (58, 62)], closed=False,
                       tension=0.8), "none"))
    s.append(P(taper(11, 49, 60, 61, 2.2, 1.4), INK, 0.55))           # mouth line
    for i in range(6):                                                # throat pleats
        x = 24 + i * 11
        s.append(P(taper(x, 62 + i * 1.2, x + 3, 74 - i * 0.4, 1.5, 1.1), INK, 0.4))
    s.append(C(26, 50, 3, "#3a3a3a"))                                 # eye
    s.append(C(56, 7, 3.2, SOFT, 0.75))                               # spout
    s.append(C(52, -2, 4.4, SOFT, 0.5))
    s.append(C(60, -12, 5.6, SOFT, 0.3))
    return 204, 96, s


def unicorn():
    s = []
    s.append(P(taper(58, 98, 50, 148, 7.5, 4)))                       # legs
    s.append(P(taper(74, 102, 70, 148, 7, 3.8)))
    s.append(P(taper(98, 100, 104, 146, 7, 3.8)))
    s.append(P(taper(110, 94, 120, 142, 7.5, 4)))
    s.append(P(blob(82, 90, 34, 21, 11, 0.05)))                       # barrel
    s.append(P(taper(106, 80, 128, 50, 15, 10)))                      # neck
    s.append(P(catmull([(120, 56), (126, 40), (140, 30), (158, 26),   # head
                        (168, 32), (160, 42), (142, 52), (128, 62)])))
    s.append(P("M142,28L150,2L156,30Z", SOFT, 0.95))                  # horn
    s.append(P(catmull([(128, 36), (126, 20), (138, 32)], tension=1.2)))  # ear
    s.append(P(catmull([(132, 34), (120, 40), (124, 54), (112, 58),   # mane
                        (116, 70), (104, 78), (102, 62), (110, 48),
                        (114, 36), (124, 28)]), SOFT, 0.8))
    s.append(P(catmull([(50, 80), (32, 82), (18, 98), (16, 122), (26, 136),
                        (26, 114), (36, 98), (50, 92)]), SOFT, 0.85))  # tail
    s.append(C(150, 36, 2.6, "#3a3a3a"))                              # eye
    return 176, 156, s


def sasquatch():
    s = []
    s.append(P(fluffy(40, 142, 15, 13, 8, 0.16)))                     # feet
    s.append(P(fluffy(86, 142, 15, 13, 8, 0.16)))
    s.append(P(fluffy(64, 96, 36, 46, 15, 0.1)))                      # body
    s.append(P(fluffy(20, 94, 12, 28, 10, 0.17, 0.2)))                # arms
    s.append(P(fluffy(108, 94, 12, 28, 10, 0.17, -0.2)))
    s.append(P(fluffy(64, 38, 23, 21, 11, 0.12)))                     # head
    s.append(P(blob(64, 42, 13, 14, 9, 0.05), SOFT, 0.75))            # face
    s.append(C(58, 38, 2.6, "#3a3a3a"))
    s.append(C(70, 38, 2.6, "#3a3a3a"))
    s.append(P(catmull([(58, 50), (64, 53), (70, 50)], closed=False), "none"))
    return 130, 166, s


def fir():
    s = []
    s.append(P("M42,112L52,112L56,168L38,168Z", INK, 0.85))           # trunk
    tiers = ((20, 62, 14), (44, 96, 24), (72, 134, 34), (98, 166, 44))
    for top, bot, half in tiers:
        pts = [(47, top)]
        steps = 5
        for i in range(1, steps + 1):
            t = i / steps
            x = 47 + half * t
            y = top + (bot - top) * t
            pts.append((x - half * 0.16, y - (bot - top) * 0.07))
            pts.append((x, y))
        for i in range(steps, 0, -1):
            t = i / steps
            x = 47 - half * t
            y = top + (bot - top) * t
            pts.append((x, y))
            pts.append((x + half * 0.16, y - (bot - top) * 0.07))
        s.append(P(catmull(pts, tension=0.55), op="0.95"))
    return 96, 172, s


def palm():
    s = []
    s.append(P(catmull([(62, 170), (58, 124), (64, 86), (82, 58),     # trunk
                        (96, 62), (80, 88), (76, 126), (80, 170)])))
    for i, ang in enumerate((-2.95, -2.35, -1.75, -1.15, -0.55, -0.1, 0.42)):
        s.append(P(leaf(88, 56, ang, 56 + jit(8), 11, 0.42 if i % 2 else -0.3), op="0.92"))
    s.append(C(84, 66, 5, INK, 0.8))                                  # coconuts
    s.append(C(94, 70, 4.4, INK, 0.8))
    s.append(C(76, 72, 4, INK, 0.8))
    return 170, 174, s


def moon():
    s = []
    s.append('<path fill-rule="evenodd" fill="#fff" d="'
             'M8,62A50,50 0 1,1 108,62A50,50 0 1,1 8,62Z'
             'M36,54A44,44 0 1,1 124,54A44,44 0 1,1 36,54Z"/>')       # crescent
    for x, y, r in ((106, 22, 6), (122, 62, 8), (100, 100, 5), (82, 16, 3.6)):
        s.append(P(f"M{f(x)},{f(y - r)}"
                   f"Q{f(x + r * 0.24)},{f(y - r * 0.24)} {f(x + r)},{f(y)}"
                   f"Q{f(x + r * 0.24)},{f(y + r * 0.24)} {f(x)},{f(y + r)}"
                   f"Q{f(x - r * 0.24)},{f(y + r * 0.24)} {f(x - r)},{f(y)}"
                   f"Q{f(x - r * 0.24)},{f(y - r * 0.24)} {f(x)},{f(y - r)}Z",
                   SOFT, 0.9))
    return 134, 124, s


def raincloud():
    s = []
    s.append(P(fluffy(80, 44, 56, 23, 9, 0.075)))
    for i in range(6):
        x = 32 + i * 19 + jit(3)
        s.append(P(taper(x, 76, x - 7, 108 + jit(6), 2.4, 1.4), SOFT, 0.7))
    return 164, 118, s


def wave():
    s = []
    s.append(P("M2,92C42,92 58,38 104,28C148,18 176,38 180,68"
               "C166,46 140,40 120,54C142,58 152,76 146,94L2,94Z"))
    for cx, cy, r in ((158, 34, 6), (172, 48, 4.4), (146, 24, 4), (128, 22, 3)):
        s.append(C(cx, cy, r, SOFT, 0.8))
    return 192, 100, s


def notes():
    s = []
    s.append(P("M44,16L96,6L96,16L44,26Z"))                           # beam
    s.append(P("M44,16L50,16L50,92L44,92Z"))                          # stems
    s.append(P("M90,6L96,6L96,80L90,80Z"))
    s.append(P(blob(30, 96, 17, 12, 9, 0.04, 0.3)))                   # heads
    s.append(P(blob(76, 84, 17, 12, 9, 0.04, 0.3)))
    return 116, 114, s


FIGURES = [
    ("giraffe", giraffe), ("piano", winged_piano), ("labradoodle", labradoodle),
    ("whale", whale), ("unicorn", unicorn), ("sasquatch", sasquatch),
    ("fir", fir), ("palm", palm), ("moon", moon),
    ("raincloud", raincloud), ("wave", wave), ("notes", notes),
]

out = ["/* GENERATED by tools/make_figures.py — edit that, not this. */",
       "", "export const FIGURES = ["]
for name, fn in FIGURES:
    w, h, parts = fn()
    body = "".join(parts).replace('"', "'")
    out.append(f'  {{ id: "{name}", w: {w}, h: {h}, svg: "{body}" }},')
out.append("];")
open("figures.js", "w").write("\n".join(out) + "\n")
print(f"figures.js — {len(FIGURES)} figures")
