"""Builds the 'OLSC Osma' display typeface.

A monoline Latin display face drawn in the geometric, looped and hooked fashion of
Osmanya (Far Soomaali / Cismaaniya) lettering. Glyphs are defined as centre-line
strokes and expanded into filled TrueType outlines with rounded caps and joins.
"""

from __future__ import annotations

import math
import os
from typing import Iterable, Sequence

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

Point = tuple[float, float]

CAP = 700.0
STROKE = 78.0


# --------------------------------------------------------------------------
# Geometry helpers
# --------------------------------------------------------------------------

def cubic(p0: Point, c1: Point, c2: Point, p3: Point, steps: int = 18) -> list[Point]:
    pts: list[Point] = []
    for i in range(1, steps + 1):
        t = i / steps
        mt = 1 - t
        x = mt**3 * p0[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t**3 * p3[0]
        y = mt**3 * p0[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


def path(*items) -> list[Point]:
    """Build a polyline from points and cubic segments.

    Points are (x, y) tuples. A cubic segment is ("c", c1, c2, end).
    """
    pts: list[Point] = []
    for item in items:
        if isinstance(item, tuple) and len(item) == 4 and item[0] == "c":
            _, c1, c2, end = item
            start = pts[-1]
            pts.extend(cubic(start, c1, c2, end))
        else:
            pts.append((float(item[0]), float(item[1])))
    return pts


def circle_pts(cx: float, cy: float, rx: float, ry: float | None = None, steps: int = 64, cw: bool = True) -> list[Point]:
    ry = rx if ry is None else ry
    pts = []
    for i in range(steps):
        angle = (2 * math.pi * i / steps) * (-1 if cw else 1)
        pts.append((cx + rx * math.cos(angle), cy + ry * math.sin(angle)))
    return pts


def signed_area(pts: Sequence[Point]) -> float:
    area = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        area += x1 * y2 - x2 * y1
    return area / 2


def ensure_orientation(pts: list[Point], clockwise: bool) -> list[Point]:
    area = signed_area(pts)
    is_clockwise = area < 0
    if is_clockwise != clockwise:
        return list(reversed(pts))
    return pts


def offset_stroke(pts: Sequence[Point], width: float) -> list[Point]:
    """Expand an open polyline into a single closed outline with round caps."""
    r = width / 2
    clean: list[Point] = []
    for p in pts:
        if not clean or math.dist(clean[-1], p) > 0.5:
            clean.append(p)

    normals: list[Point] = []
    tangents: list[Point] = []
    n = len(clean)
    for i in range(n):
        if i == 0:
            dx, dy = clean[1][0] - clean[0][0], clean[1][1] - clean[0][1]
        elif i == n - 1:
            dx, dy = clean[-1][0] - clean[-2][0], clean[-1][1] - clean[-2][1]
        else:
            dx, dy = clean[i + 1][0] - clean[i - 1][0], clean[i + 1][1] - clean[i - 1][1]
        length = math.hypot(dx, dy) or 1.0
        tx, ty = dx / length, dy / length
        tangents.append((tx, ty))
        normals.append((-ty, tx))

    left = [(clean[i][0] + normals[i][0] * r, clean[i][1] + normals[i][1] * r) for i in range(n)]
    right = [(clean[i][0] - normals[i][0] * r, clean[i][1] - normals[i][1] * r) for i in range(n)]

    # End caps: semicircle from left side over the tip to right side.
    end_cap: list[Point] = []
    tx, ty = tangents[-1]
    nx, ny = normals[-1]
    ex, ey = clean[-1]
    for i in range(1, 10):
        angle = math.pi * i / 10
        # Rotate normal towards tangent through the forward half-circle.
        ox = nx * math.cos(angle) + tx * math.sin(angle)
        oy = ny * math.cos(angle) + ty * math.sin(angle)
        end_cap.append((ex + ox * r, ey + oy * r))

    start_cap: list[Point] = []
    tx, ty = tangents[0]
    nx, ny = normals[0]
    sx, sy = clean[0]
    for i in range(1, 10):
        angle = math.pi * i / 10
        ox = -nx * math.cos(angle) - tx * math.sin(angle)
        oy = -ny * math.cos(angle) - ty * math.sin(angle)
        start_cap.append((sx + ox * r, sy + oy * r))

    outline = left + end_cap + list(reversed(right)) + start_cap
    return ensure_orientation(outline, clockwise=True)


def join_discs(pts: Sequence[Point], width: float, threshold_deg: float = 16.0) -> list[list[Point]]:
    """Round off sharp corners by adding filled discs at interior joints."""
    discs: list[list[Point]] = []
    r = width / 2
    n = len(pts)
    for i in range(1, n - 1):
        ax, ay = pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]
        bx, by = pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]
        la, lb = math.hypot(ax, ay), math.hypot(bx, by)
        if la < 1e-3 or lb < 1e-3:
            continue
        dot = max(-1.0, min(1.0, (ax * bx + ay * by) / (la * lb)))
        angle = math.degrees(math.acos(dot))
        if angle > threshold_deg:
            discs.append(ensure_orientation(circle_pts(pts[i][0], pts[i][1], r, steps=20), clockwise=True))
    return discs


def ring_contours(cx: float, cy: float, rx: float, ry: float, width: float) -> list[list[Point]]:
    outer = ensure_orientation(circle_pts(cx, cy, rx + width / 2, ry + width / 2, steps=72), clockwise=True)
    inner = ensure_orientation(circle_pts(cx, cy, rx - width / 2, ry - width / 2, steps=64), clockwise=False)
    return [outer, inner]


def disc_contour(cx: float, cy: float, r: float) -> list[Point]:
    return ensure_orientation(circle_pts(cx, cy, r, steps=28), clockwise=True)


# --------------------------------------------------------------------------
# Glyph definitions (centre-line strokes)
# --------------------------------------------------------------------------

def S(label: str, pts: list[Point], width: float = STROKE) -> dict:
    return {"kind": "stroke", "pts": pts, "width": width}


def R(label: str, cx: float, cy: float, rx: float, ry: float, width: float = STROKE) -> dict:
    return {"kind": "ring", "cx": cx, "cy": cy, "rx": rx, "ry": ry, "width": width}


def D(label: str, cx: float, cy: float, r: float) -> dict:
    return {"kind": "disc", "cx": cx, "cy": cy, "r": r}


def circle_orient(cx: float, cy: float, rx: float, ry: float, a0: float, a1: float, steps: int = 46) -> list[Point]:
    pts: list[Point] = []
    for i in range(steps + 1):
        angle = math.radians(a0 + (a1 - a0) * i / steps)
        pts.append((cx + rx * math.cos(angle), cy + ry * math.sin(angle)))
    return pts


UPPER: dict[str, dict] = {}

UPPER["A"] = {
    "adv": 660,
    "strokes": [
        S("shape", path(
            (160, 130),
            ("c", (100, 122), (72, 82), (92, 35)),
            ("c", (118, 8), (152, 42), (185, 165)),
            ("c", (222, 310), (258, 495), (295, 665)),
            ("c", (365, 485), (450, 250), (522, 60)),
            ("c", (548, 15), (592, 38), (580, 105)),
        )),
        S("bar", path((175, 255), ("c", (250, 225), (350, 225), (425, 255)))),
    ],
}

UPPER["B"] = {
    "adv": 590,
    "strokes": [
        S("stem", path((122, 18), ("c", (110, 240), (112, 490), (128, 630)), ("c", (140, 690), (196, 688), (200, 634)))),
        S("top", path((126, 646), ("c", (330, 668), (440, 620), (432, 532)), ("c", (424, 448), (310, 415), (125, 420)))),
        S("bottom", path((125, 420), ("c", (355, 432), (472, 372), (458, 236)), ("c", (444, 80), (290, 35), (118, 52)))),
    ],
}

UPPER["C"] = {
    "adv": 570,
    "strokes": [
        S("bowl", path(
            (450, 560),
            ("c", (432, 652), (320, 698), (210, 656)),
            ("c", (110, 616), (70, 500), (75, 350)),
            ("c", (80, 190), (150, 60), (280, 30)),
            ("c", (372, 10), (452, 55), (472, 142)),
        )),
    ],
}

UPPER["D"] = {
    "adv": 630,
    "strokes": [
        S("stem", path((124, 18), ("c", (110, 240), (112, 480), (128, 630)), ("c", (140, 690), (196, 688), (200, 634)))),
        S("bowl", path((128, 645), ("c", (390, 690), (540, 560), (535, 350)), ("c", (530, 130), (370, 10), (125, 55)))),
    ],
}

UPPER["E"] = {
    "adv": 530,
    "strokes": [
        S("stem", path((130, 24), ("c", (112, 240), (112, 470), (132, 640)), ("c", (144, 690), (196, 688), (200, 634)))),
        S("top", path((128, 650), ("c", (240, 678), (350, 665), (428, 638)), ("c", (462, 625), (470, 585), (438, 562)))),
        S("mid", path((120, 362), ("c", (220, 345), (310, 380), (376, 354)), ("c", (405, 343), (408, 305), (382, 290)))),
        S("bottom", path((118, 42), ("c", (232, 22), (350, 48), (430, 36)), ("c", (466, 30), (482, 62), (458, 98)))),
    ],
}

UPPER["F"] = {
    "adv": 480,
    "strokes": [
        S("stem", path((130, 24), ("c", (112, 240), (112, 470), (132, 640)), ("c", (144, 690), (196, 688), (200, 634)))),
        S("top", path((128, 650), ("c", (228, 678), (332, 665), (410, 638)), ("c", (444, 625), (452, 585), (420, 562)))),
        S("mid", path((120, 366), ("c", (205, 350), (285, 380), (342, 355)), ("c", (368, 345), (370, 308), (346, 294)))),
    ],
}

UPPER["G"] = {
    "adv": 600,
    "strokes": [
        S("bowl", path(
            (450, 560),
            ("c", (432, 652), (320, 698), (210, 656)),
            ("c", (110, 616), (70, 500), (75, 350)),
            ("c", (80, 190), (150, 60), (280, 30)),
            ("c", (370, 8), (458, 55), (478, 150)),
            ("c", (492, 225), (485, 305), (430, 332)),
            (335, 330),
        )),
    ],
}

UPPER["H"] = {
    "adv": 650,
    "strokes": [
        S("left", path((122, 20), ("c", (108, 230), (110, 470), (130, 640)), ("c", (142, 690), (196, 688), (198, 634)))),
        S("right", path((500, 20), ("c", (486, 230), (490, 470), (508, 640)), ("c", (520, 690), (574, 688), (576, 634)))),
        S("bridge", path((122, 378), ("c", (215, 414), (275, 305), (370, 342)), ("c", (425, 364), (458, 385), (505, 356)))),
    ],
}

UPPER["I"] = {
    "adv": 280,
    "strokes": [S("stem", path((160, 22), ("c", (134, 235), (112, 460), (96, 672))))],
}

UPPER["J"] = {
    "adv": 490,
    "strokes": [
        S("hook", path(
            (338, 642),
            ("c", (338, 450), (336, 260), (328, 160)),
            ("c", (318, 52), (240, 8), (150, 35)),
            ("c", (90, 52), (66, 118), (102, 174)),
        )),
    ],
}

UPPER["K"] = {
    "adv": 630,
    "strokes": [
        S("stem", path((124, 18), ("c", (110, 230), (112, 480), (130, 648)), ("c", (142, 692), (196, 688), (198, 636)))),
        S("arm", path((535, 652), ("c", (430, 610), (290, 500), (140, 365)))),
        S("leg", path((228, 425), ("c", (345, 330), (450, 190), (548, 68)), ("c", (572, 34), (545, -2), (505, 18)))),
    ],
}

UPPER["L"] = {
    "adv": 510,
    "strokes": [
        S("shape", path(
            (145, 655),
            ("c", (122, 470), (112, 270), (115, 92)),
            ("c", (118, 35), (175, 20), (245, 38)),
            ("c", (340, 62), (420, 105), (435, 160)),
            ("c", (446, 206), (406, 238), (368, 205)),
        )),
    ],
}

UPPER["M"] = {
    "adv": 770,
    "strokes": [
        S("shape", path(
            (105, 28),
            ("c", (108, 250), (120, 470), (135, 650)),
            ("c", (150, 700), (230, 700), (275, 640)),
            ("c", (312, 590), (332, 520), (350, 448)),
            ("c", (370, 520), (395, 595), (435, 645)),
            ("c", (480, 700), (555, 700), (570, 650)),
            ("c", (582, 470), (590, 250), (595, 28)),
        )),
    ],
}

UPPER["N"] = {
    "adv": 650,
    "strokes": [
        S("left", path((128, 18), ("c", (112, 230), (112, 470), (130, 648)), ("c", (142, 692), (196, 688), (198, 636)))),
        S("diag", path((130, 648), ("c", (252, 520), (372, 215), (495, 48)))),
        S("right", path((506, 652), ("c", (522, 470), (520, 230), (505, 22)))),
    ],
}

UPPER["O"] = {
    "adv": 600,
    "strokes": [R("ring", 300, 350, 208, 298)],
}

UPPER["P"] = {
    "adv": 580,
    "strokes": [
        S("stem", path((124, 18), ("c", (110, 230), (112, 480), (130, 640)), ("c", (142, 692), (196, 688), (200, 634)))),
        S("bowl", path((128, 646), ("c", (332, 686), (472, 620), (462, 518)), ("c", (450, 408), (310, 328), (130, 340)))),
    ],
}

UPPER["Q"] = {
    "adv": 620,
    "strokes": [
        R("ring", 295, 355, 205, 292),
        S("tail", path(
            (345, 208),
            ("c", (420, 158), (505, 104), (500, 40)),
            ("c", (495, -10), (425, -26), (365, 15)),
            ("c", (335, 35), (330, 70), (362, 88)),
        )),
    ],
}

UPPER["R"] = {
    "adv": 630,
    "strokes": [
        S("stem", path((124, 18), ("c", (110, 230), (112, 480), (130, 640)), ("c", (142, 692), (196, 688), (200, 634)))),
        S("bowl", path((128, 646), ("c", (328, 684), (456, 616), (446, 518)), ("c", (434, 414), (306, 336), (130, 340)))),
        S("leg", path((282, 345), ("c", (365, 286), (440, 190), (520, 70)), ("c", (540, 34), (505, -2), (465, 22)))),
    ],
}

UPPER["S"] = {
    "adv": 570,
    "strokes": [
        S("curve", path(
            (470, 618),
            ("c", (430, 690), (300, 702), (210, 666)),
            ("c", (110, 626), (95, 500), (170, 425)),
            ("c", (240, 355), (340, 340), (400, 265)),
            ("c", (470, 180), (460, 70), (360, 35)),
            ("c", (260, 0), (130, 24), (78, 110)),
            ("c", (60, 142), (70, 182), (106, 192)),
        ), width=84),
    ],
}

UPPER["T"] = {
    "adv": 610,
    "strokes": [
        S("top", path((85, 640), ("c", (140, 686), (230, 676), (300, 664)), ("c", (370, 676), (460, 686), (520, 640)))),
        S("stem", path(
            (300, 664),
            ("c", (300, 470), (295, 250), (285, 120)),
            ("c", (280, 55), (230, 25), (175, 55)),
            ("c", (145, 72), (138, 115), (165, 142)),
        )),
    ],
}

UPPER["U"] = {
    "adv": 650,
    "strokes": [
        S("bowl", path(
            (105, 650),
            ("c", (92, 692), (150, 702), (175, 655)),
            ("c", (180, 470), (175, 240), (200, 130)),
            ("c", (225, 35), (420, 30), (470, 130)),
            ("c", (500, 200), (495, 460), (490, 650)),
            ("c", (486, 694), (542, 700), (560, 656)),
        )),
    ],
}

UPPER["V"] = {
    "adv": 610,
    "strokes": [
        S("shape", path(
            (85, 650),
            ("c", (70, 690), (120, 700), (148, 655)),
            ("c", (160, 480), (240, 240), (300, 58)),
            ("c", (318, 10), (358, 10), (372, 58)),
            ("c", (430, 240), (495, 480), (510, 650)),
            ("c", (522, 692), (575, 690), (582, 640)),
        )),
    ],
}

UPPER["W"] = {
    "adv": 860,
    "strokes": [
        S("shape", path(
            (70, 650),
            ("c", (56, 694), (110, 702), (136, 658)),
            ("c", (160, 490), (195, 260), (238, 75)),
            ("c", (254, 22), (292, 22), (306, 75)),
            ("c", (340, 235), (382, 400), (410, 520)),
            ("c", (422, 572), (456, 572), (468, 520)),
            ("c", (496, 400), (538, 235), (572, 75)),
            ("c", (586, 22), (624, 22), (640, 75)),
            ("c", (682, 260), (720, 490), (742, 650)),
            ("c", (766, 696), (822, 692), (810, 646)),
        )),
    ],
}

UPPER["X"] = {
    "adv": 660,
    "strokes": [
        S("one", path(
            (510, 648),
            ("c", (532, 696), (476, 706), (446, 660)),
            ("c", (340, 500), (190, 200), (95, 48)),
            ("c", (75, 10), (110, -6), (145, 20)),
        )),
        S("two", path(
            (95, 648),
            ("c", (75, 696), (130, 706), (160, 660)),
            ("c", (260, 500), (410, 200), (505, 48)),
            ("c", (525, 10), (560, -4), (588, 22)),
        )),
    ],
}

UPPER["Y"] = {
    "adv": 610,
    "strokes": [
        S("left", path((85, 650), ("c", (68, 692), (122, 702), (152, 658)), ("c", (176, 560), (245, 430), (300, 335)))),
        S("right", path((515, 650), ("c", (532, 692), (478, 702), (448, 658)), ("c", (424, 560), (355, 430), (300, 335)))),
        S("stem", path(
            (300, 335),
            ("c", (298, 250), (298, 170), (295, 95)),
            ("c", (292, 15), (240, -45), (160, -35)),
            ("c", (100, -28), (72, 25), (108, 65)),
            ("c", (128, 86), (160, 80), (172, 58)),
        )),
    ],
}

UPPER["Z"] = {
    "adv": 590,
    "strokes": [
        S("top", path((88, 640), ("c", (78, 682), (125, 694), (175, 682)), ("c", (260, 668), (370, 668), (460, 655)))),
        S("diag", path((455, 660), ("c", (430, 555), (330, 330), (240, 170)), ("c", (205, 105), (170, 55), (115, 45)))),
        S("bottom", path((112, 48), ("c", (220, 22), (370, 40), (470, 52)), ("c", (516, 58), (536, 96), (512, 138)))),
    ],
}


DIGITS: dict[str, dict] = {}
DIGITS["0"] = {"adv": 580, "strokes": [R("ring", 290, 350, 190, 298)]}
DIGITS["1"] = {
    "adv": 400,
    "strokes": [S("one", path((165, 555), (278, 668), (278, 30)))],
}
DIGITS["2"] = {
    "adv": 560,
    "strokes": [
        S("curve", path(
            (105, 575),
            ("c", (145, 705), (420, 715), (438, 580)),
            ("c", (452, 450), (245, 300), (105, 42)),
            ("c", (230, 25), (370, 45), (458, 42)),
        )),
    ],
}
DIGITS["3"] = {
    "adv": 560,
    "strokes": [
        S("curve", path(
            (100, 585),
            ("c", (185, 705), (430, 705), (432, 575)),
            ("c", (434, 470), (310, 425), (215, 425)),
            ("c", (335, 425), (465, 365), (452, 235)),
            ("c", (440, 40), (175, 15), (92, 120)),
        )),
    ],
}
DIGITS["4"] = {
    "adv": 570,
    "strokes": [
        S("slant", path((372, 680), (95, 205), (480, 205))),
        S("stem", path((372, 680), (372, 25))),
    ],
}
DIGITS["5"] = {
    "adv": 560,
    "strokes": [
        S("curve", path(
            (425, 655),
            ("c", (330, 678), (200, 660), (132, 652)),
            (128, 392),
            ("c", (255, 445), (450, 410), (445, 250)),
            ("c", (438, 50), (175, 15), (92, 120)),
        )),
    ],
}
DIGITS["6"] = {
    "adv": 570,
    "strokes": [
        S("curve", path(
            (415, 640),
            ("c", (290, 725), (115, 600), (108, 345)),
            ("c", (102, 140), (195, 25), (315, 32)),
            ("c", (455, 40), (470, 190), (440, 280)),
            ("c", (400, 405), (200, 425), (122, 325)),
        )),
    ],
}
DIGITS["7"] = {
    "adv": 540,
    "strokes": [
        S("seven", path((95, 655), ("c", (215, 678), (355, 652), (450, 660)), ("c", (395, 470), (325, 245), (240, 28)))),
    ],
}
DIGITS["8"] = {
    "adv": 580,
    "strokes": [
        S("curve", path(
            (290, 375),
            ("c", (150, 430), (138, 600), (290, 662)),
            ("c", (442, 600), (430, 430), (290, 375)),
            ("c", (125, 320), (98, 120), (290, 42)),
            ("c", (482, 120), (455, 320), (290, 375)),
        )),
    ],
}
DIGITS["9"] = {
    "adv": 570,
    "strokes": [
        S("curve", path(
            (155, 70),
            ("c", (280, -20), (455, 100), (462, 355)),
            ("c", (468, 560), (375, 675), (255, 668)),
            ("c", (115, 660), (100, 510), (130, 420)),
            ("c", (170, 295), (370, 275), (448, 375)),
        )),
    ],
}


def build_contours(glyph_def: dict) -> list[list[tuple[int, int]]]:
    contours: list[list[Point]] = []
    for item in glyph_def["strokes"]:
        kind = item["kind"]
        if kind == "ring":
            contours.extend(ring_contours(item["cx"], item["cy"], item["rx"], item["ry"], item["width"]))
        elif kind == "disc":
            contours.append(disc_contour(item["cx"], item["cy"], item["r"]))
        else:
            pts = item["pts"]
            width = item["width"]
            contours.append(offset_stroke(pts, width))
            contours.extend(join_discs(pts, width))
    shear = 0.065
    return [[(round(x + y * shear), round(y)) for x, y in contour] for contour in contours]


def bounds(glyph_def: dict) -> tuple[float, float, float, float]:
    xs: list[float] = []
    ys: list[float] = []
    for item in glyph_def["strokes"]:
        kind = item["kind"]
        if kind == "ring":
            xs += [item["cx"] - item["rx"] - item["width"] / 2, item["cx"] + item["rx"] + item["width"] / 2]
            ys += [item["cy"] - item["ry"] - item["width"] / 2, item["cy"] + item["ry"] + item["width"] / 2]
        elif kind == "disc":
            xs += [item["cx"] - item["r"], item["cx"] + item["r"]]
            ys += [item["cy"] - item["r"], item["cy"] + item["r"]]
        else:
            w = item["width"] / 2
            xs += [p[0] - w for p in item["pts"]] + [p[0] + w for p in item["pts"]]
            ys += [p[1] - w for p in item["pts"]] + [p[1] + w for p in item["pts"]]
    return min(xs), min(ys), max(xs), max(ys)


def shift_glyph(glyph_def: dict, dx: float) -> dict:
    out = {"adv": glyph_def["adv"], "strokes": []}
    for item in glyph_def["strokes"]:
        copy = dict(item)
        if item["kind"] == "ring" or item["kind"] == "disc":
            copy["cx"] = item["cx"] + dx
        else:
            copy["pts"] = [(x + dx, y) for x, y in item["pts"]]
        out["strokes"].append(copy)
    return out


def small_cap(glyph_def: dict, scale_y: float = 0.74, scale_x: float = 0.84) -> dict:
    out = {"adv": round(glyph_def["adv"] * 0.86), "strokes": []}
    for item in glyph_def["strokes"]:
        copy = dict(item)
        if item["kind"] == "ring" or item["kind"] == "disc":
            copy["cx"] = item["cx"] * scale_x
            copy["cy"] = item["cy"] * scale_y
            copy["rx"] = item["rx"] * scale_x
            copy["ry"] = item["ry"] * scale_y
            if item["kind"] == "disc":
                copy["r"] = item["r"] * 0.9
        else:
            copy["pts"] = [(x * scale_x, y * scale_y) for x, y in item["pts"]]
            copy["width"] = item["width"] * 0.9
        out["strokes"].append(copy)
    return out


PUNCTUATION: dict[str, dict] = {
    "space": {"adv": 270, "strokes": []},
    "period": {"adv": 250, "strokes": [D("dot", 120, 68, 44)]},
    "comma": {
        "adv": 260,
        "strokes": [S("tail", path((140, 120), ("c", (155, 65), (130, 10), (72, -48))), width=58)],
    },
    "middot": {"adv": 330, "strokes": [D("dot", 150, 310, 40)]},
    "colon": {
        "adv": 270,
        "strokes": [D("top", 125, 430, 42), D("bottom", 125, 85, 42)],
    },
    "semicolon": {
        "adv": 280,
        "strokes": [
            D("top", 125, 430, 42),
            S("tail", path((140, 120), ("c", (155, 65), (130, 10), (72, -48))), width=58),
        ],
    },
    "hyphen": {"adv": 420, "strokes": [S("bar", path((75, 315), (315, 315)), width=68)]},
    "endash": {"adv": 540, "strokes": [S("bar", path((55, 315), (455, 315)), width=68)]},
    "emdash": {"adv": 800, "strokes": [S("bar", path((60, 315), (700, 315)), width=68)]},
    "apostrophe": {"adv": 240, "strokes": [S("tick", path((130, 680), (100, 535)), width=54)]},
    "quotedbl": {
        "adv": 380,
        "strokes": [S("one", path((130, 680), (100, 540)), width=52), S("two", path((290, 680), (260, 540)), width=52)],
    },
    "question": {
        "adv": 520,
        "strokes": [
            S("curve", path(
                (105, 570),
                ("c", (150, 700), (400, 710), (412, 570)),
                ("c", (422, 445), (282, 420), (272, 300)),
                ("c", (268, 260), (268, 230), (268, 215)),
            )),
            D("dot", 268, 80, 42),
        ],
    },
    "exclamation": {
        "adv": 280,
        "strokes": [S("stem", path((150, 685), (150, 235)), width=74), D("dot", 150, 78, 42)],
    },
    "slash": {"adv": 500, "strokes": [S("slash", path((395, 700), (95, -40)), width=64)]},
    "parenleft": {
        "adv": 330,
        "strokes": [S("arc", path(*circle_orient(cx=320, cy=320, rx=190, ry=365, a0=130, a1=230)), width=60)],
    },
    "parenright": {
        "adv": 330,
        "strokes": [S("arc", path(*circle_orient(cx=10, cy=320, rx=190, ry=365, a0=-50, a1=50)), width=60)],
    },
    "plus": {
        "adv": 560,
        "strokes": [S("h", path((95, 330), (440, 330)), width=66), S("v", path((268, 505), (268, 155)), width=66)],
    },
    "bullet": {"adv": 360, "strokes": [D("dot", 165, 320, 46)]},
    "ampersand": {
        "adv": 660,
        "strokes": [
            S("amp", path(
                (430, 610),
                ("c", (360, 695), (185, 700), (125, 590)),
                ("c", (78, 500), (145, 415), (250, 335)),
                ("c", (350, 260), (455, 180), (420, 95)),
                ("c", (385, -5), (170, -10), (105, 100)),
                ("c", (62, 180), (100, 280), (230, 355)),
                ("c", (330, 415), (430, 480), (500, 590)),
            )),
        ],
    },
    "quoteleft": {
        "adv": 270,
        "strokes": [S("tick", path((165, 600), ("c", (190, 655), (178, 712), (128, 742))), width=52)],
    },
    "quoteright": {
        "adv": 270,
        "strokes": [S("tick", path((110, 742), ("c", (160, 712), (188, 655), (165, 600))), width=52)],
    },
    "quotedblleft": {
        "adv": 410,
        "strokes": [
            S("one", path((165, 600), ("c", (190, 655), (178, 712), (128, 742))), width=52),
            S("two", path((305, 600), ("c", (330, 655), (318, 712), (268, 742))), width=52),
        ],
    },
    "quotedblright": {
        "adv": 410,
        "strokes": [
            S("one", path((110, 742), ("c", (160, 712), (188, 655), (165, 600))), width=52),
            S("two", path((250, 742), ("c", (300, 712), (328, 655), (305, 600))), width=52),
        ],
    },
    "ellipsis": {
        "adv": 520,
        "strokes": [D("d1", 120, 72, 40), D("d2", 250, 72, 40), D("d3", 380, 72, 40)],
    },
    "arrowright": {
        "adv": 560,
        "strokes": [
            S("shaft", path((70, 330), (430, 330)), width=58),
            S("head", path((325, 440), (448, 330), (325, 220)), width=58),
        ],
    },
    "percent": {
        "adv": 640,
        "strokes": [
            S("slash", path((440, 680), (140, 25)), width=54),
            R("top", 180, 565, 72, 78, width=48),
            R("bottom", 395, 140, 72, 78, width=48),
        ],
    },
    "numbersign": {
        "adv": 580,
        "strokes": [
            S("v1", path((185, 690), (140, 20)), width=56),
            S("v2", path((370, 690), (325, 20)), width=56),
            S("h1", path((80, 470), (480, 470)), width=56),
            S("h2", path((55, 225), (455, 225)), width=56),
        ],
    },
    "at": {
        "adv": 660,
        "strokes": [
            R("inner", 295, 320, 110, 125, width=58),
            S("outer", path(
                (405, 320),
                ("c", (405, 235), (450, 190), (505, 235)),
                ("c", (540, 280), (530, 470), (470, 560)),
                ("c", (390, 675), (140, 690), (78, 500)),
                ("c", (20, 310), (140, 35), (330, 30)),
                ("c", (390, 28), (450, 55), (495, 100)),
            ), width=58),
        ],
    },
    "dollar": {
        "adv": 590,
        "strokes": [
            S("s", path(
                (465, 600),
                ("c", (400, 680), (170, 680), (120, 565)),
                ("c", (82, 470), (190, 405), (285, 365)),
                ("c", (390, 320), (470, 250), (435, 150)),
                ("c", (395, 25), (170, 20), (88, 115)),
            ), width=72),
            S("bar", path((300, 690), (300, 20)), width=54),
        ],
    },
    "asterisk": {
        "adv": 500,
        "strokes": [
            S("v", path((250, 660), (250, 430)), width=52),
            S("d1", path((150, 610), (350, 480)), width=52),
            S("d2", path((350, 610), (150, 480)), width=52),
        ],
    },
    "equals": {
        "adv": 560,
        "strokes": [
            S("h1", path((70, 420), (455, 420)), width=58),
            S("h2", path((70, 240), (455, 240)), width=58),
        ],
    },
    "bracketleft": {
        "adv": 380,
        "strokes": [S("b", path((300, 690), (150, 690), (150, 15), (300, 15)), width=56)],
    },
    "bracketright": {
        "adv": 380,
        "strokes": [S("b", path((80, 690), (230, 690), (230, 15), (80, 15)), width=56)],
    },
    "braceleft": {
        "adv": 420,
        "strokes": [S("b", path(
            (330, 690),
            ("c", (240, 690), (240, 640), (240, 500)),
            ("c", (240, 410), (200, 370), (130, 352)),
            ("c", (200, 334), (240, 294), (240, 204)),
            ("c", (240, 64), (240, 15), (330, 15)),
        ), width=54)],
    },
    "braceright": {
        "adv": 420,
        "strokes": [S("b", path(
            (90, 690),
            ("c", (180, 690), (180, 640), (180, 500)),
            ("c", (180, 410), (220, 370), (290, 352)),
            ("c", (220, 334), (180, 294), (180, 204)),
            ("c", (180, 64), (180, 15), (90, 15)),
        ), width=54)],
    },
    "bar": {"adv": 300, "strokes": [S("b", path((150, 710), (150, -20)), width=60)]},
    "backslash": {"adv": 500, "strokes": [S("b", path((100, 700), (400, -40)), width=60)]},
    "less": {"adv": 580, "strokes": [S("b", path((450, 520), (115, 330), (450, 140)), width=58)]},
    "greater": {"adv": 580, "strokes": [S("b", path((110, 520), (445, 330), (110, 140)), width=58)]},
    "underscore": {"adv": 560, "strokes": [S("b", path((45, -95), (510, -95)), width=58)]},
    "asciicircum": {"adv": 540, "strokes": [S("b", path((95, 470), (270, 650), (445, 470)), width=58)]},
    "grave": {"adv": 240, "strokes": [S("tick", path((120, 760), (165, 660)), width=52)]},
    "asciitilde": {
        "adv": 640,
        "strokes": [S("wave", path((70, 330), ("c", (160, 420), (230, 240), (320, 330)), ("c", (410, 420), (480, 240), (570, 330))), width=58)],
    },
}

PUNCT_CHARS = {
    "space": " ",
    "period": ".",
    "comma": ",",
    "middot": "·",
    "colon": ":",
    "semicolon": ";",
    "hyphen": "-",
    "endash": "–",
    "emdash": "—",
    "apostrophe": "'",
    "quotedbl": '"',
    "question": "?",
    "exclamation": "!",
    "slash": "/",
    "parenleft": "(",
    "parenright": ")",
    "plus": "+",
    "bullet": "•",
    "ampersand": "&",
    "quoteleft": "‘",
    "quoteright": "’",
    "quotedblleft": "“",
    "quotedblright": "”",
    "ellipsis": "…",
    "arrowright": "→",
    "percent": "%",
    "numbersign": "#",
    "at": "@",
    "dollar": "$",
    "asterisk": "*",
    "equals": "=",
    "bracketleft": "[",
    "bracketright": "]",
    "braceleft": "{",
    "braceright": "}",
    "bar": "|",
    "backslash": "\\",
    "less": "<",
    "greater": ">",
    "underscore": "_",
    "asciicircum": "^",
    "grave": "`",
    "asciitilde": "~",
}

# left side bearing adjustment
LSB = 46


def main() -> None:
    out_path = os.path.join(os.path.dirname(__file__), "..", "public", "fonts", "olsc-osma.ttf")
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    glyph_defs: dict[str, dict] = {}
    cmap: dict[int, str] = {}
    metrics: dict[str, tuple[int, int]] = {}
    order: list[str] = [".notdef", "space"]

    notdef = {
        "adv": 520,
        "strokes": [
            S("box1", path((80, 40), (440, 40), (440, 660), (80, 660), (80, 40))),
        ],
    }
    glyph_defs[".notdef"] = notdef
    cmap[32] = "space"
    glyph_defs["space"] = {"adv": 270, "strokes": []}
    metrics["space"] = (270, 0)

    for char, definition in UPPER.items():
        shifted = shift_glyph(definition, LSB)
        name = char
        glyph_defs[name] = shifted
        cmap[ord(char)] = name
        order.append(name)

    for char, definition in UPPER.items():
        lower_def = small_cap(shift_glyph(definition, LSB))
        name = char.lower()
        glyph_defs[name] = lower_def
        cmap[ord(char.lower())] = name
        order.append(name)

    for char, definition in DIGITS.items():
        shifted = shift_glyph(definition, LSB)
        glyph_defs[char] = shifted
        cmap[ord(char)] = char
        order.append(char)

    for name, definition in PUNCTUATION.items():
        if name == "space":
            continue
        shifted = shift_glyph(definition, LSB)
        glyph_defs[name] = shifted
        cmap[ord(PUNCT_CHARS[name])] = name
        order.append(name)

    glyphs = {}
    for name in order:
        definition = glyph_defs[name]
        pen = TTGlyphPen(None)
        for contour in build_contours(definition):
            if len(contour) < 3:
                continue
            pen.moveTo(contour[0])
            for point in contour[1:]:
                pen.lineTo(point)
            pen.closePath()
        glyph = pen.glyph()
        glyphs[name] = glyph
        if name == "space":
            continue
        x_min, y_min, x_max, y_max = bounds(definition)
        adv = definition["adv"]
        # normalise: make left bound equal to LSB (except intentionally negative tails)
        metrics[name] = (round(adv), round(x_min))

    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=820, descent=-220)
    fb.setupNameTable(
        {
            "familyName": "OLSC Osma",
            "styleName": "Regular",
            "uniqueFontIdentifier": "OLSC-Osma-Regular-1.0",
            "fullName": "OLSC Osma Regular",
            "version": "Version 1.000",
            "psName": "OLSC-Osma-Regular",
            "designer": "Open Library of Somali Community (OLSC)",
            "description": "A Latin display typeface drawn in the monoline, looped style of Osmanya script.",
        }
    )
    fb.setupOS2(
        sTypoAscender=820,
        sTypoDescender=-220,
        sTypoLineGap=0,
        usWinAscent=880,
        usWinDescent=260,
        sxHeight=520,
        sCapHeight=700,
    )
    fb.setupPost()
    fb.save(out_path)
    print(f"Wrote {out_path} ({len(order)} glyphs)")


if __name__ == "__main__":
    main()
