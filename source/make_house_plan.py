"""Redraw the client's supplied house layout as a clean, measured plan sheet.
All geometry is in metres in plan coordinates: x east/right, y south/down.
"""
from dataclasses import dataclass
from html import escape
from math import fsum, isclose
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "deliverables" / "House_Plan_HD.svg"
VW, VH = 1200, 1697
PAPER = "#F4F0E7"
OPENING = "#FBF8F1"
INK = "#262D27"
MUTED = "#71776C"
FAINT = "#A7A99E"
ACCENT = "#9D6C48"
SANS = "'Avenir Next','Helvetica Neue',Arial,sans-serif"
SERIF = "Baskerville, 'Iowan Old Style', Georgia, serif"
S = 68.0
OX, OY = 270.0, 295.0
REVISION = "C"

# Plan geometry (metres)
H, T = 14.95, 0.15
CLEAR_HALF = 3.20
W = 2 * CLEAR_HALF + 3 * T  # two clear halves plus the divider and two exterior walls
DOOR_WIDTH = 0.81
CORNER_JAMB = 0.10
XL = T
XR = W - T
XL_WALL0 = XL + CLEAR_HALF
XL_WALL1 = XL_WALL0 + T
# horizontal levels, left column (clear depths supplied in the sketch)
Y_UTILITY0, Y_UTILITY1 = T, T + 1.34                    # 0.15, 1.49
Y_BED1_0, Y_BED1_1 = Y_UTILITY1 + T, Y_UTILITY1 + T + 3.81
Y_BED2_0, Y_BED2_1 = Y_BED1_1 + T, Y_BED1_1 + T + 3.13
Y_LIVING_0, Y_LIVING_1 = Y_BED2_1 + T, Y_BED2_1 + T + 5.92
# right column: kitchen = 1.42 + 5.31 clear; then bath 1.80, bath 1.64, bed 4.03
Y_KITCHEN0 = T
KITCHEN_DEPTH = 1.42 + 5.31                             # reference split of one clear span
Y_KITCHEN1 = Y_KITCHEN0 + KITCHEN_DEPTH                  # 6.88
Y_BATH1_0, Y_BATH1_1 = Y_KITCHEN1 + T, Y_KITCHEN1 + T + 1.80
Y_BATH2_0, Y_BATH2_1 = Y_BATH1_1 + T, Y_BATH1_1 + T + 1.64
Y_BED3_0, Y_BED3_1 = Y_BATH2_1 + T, Y_BATH2_1 + T + 4.03
# horizontal split for the corridor / right-hand wet rooms
X_CORR1 = XL_WALL1 + .93                                # maintain clear hallway width
X_BATH0 = X_CORR1 + T
assert isclose(XR - XL_WALL1, CLEAR_HALF), "Width chain must close"
assert isclose(Y_LIVING_1, H - T) and isclose(Y_BED3_1, H - T), "Depth chains must close"


@dataclass(frozen=True)
class Door:
    name: str
    hinge: tuple[float, float]
    along: tuple[int, int]   # unit direction from hinge toward latch
    opens: tuple[int, int]   # unit direction from hinge toward the open leaf tip

    def __post_init__(self):
        assert sum(abs(n) for n in self.along) == sum(abs(n) for n in self.opens) == 1
        assert sum(a * b for a, b in zip(self.along, self.opens)) == 0

    def point(self, direction):
        return tuple(c + v * DOOR_WIDTH for c, v in zip(self.hinge, direction))

    @property
    def span(self):
        axis = 0 if self.along[0] else 1
        return tuple(sorted((self.hinge[axis], self.point(self.along)[axis])))

    @property
    def sweep(self):
        return int(self.opens[0] * self.along[1] - self.opens[1] * self.along[0] > 0)


# Preserve the established handedness; size each cut, leaf and swing from DOOR_WIDTH.
ENTRY = Door("entry", (2.60, 0), (1, 0), (0, -1))
BED1 = Door("bedroom-nw", (XL_WALL0, Y_BED1_1 - .08), (0, -1), (-1, 0))
BED2 = Door("bedroom-w", (XL_WALL0, Y_BED2_0 + CORNER_JAMB), (0, 1), (-1, 0))
BATH1 = Door("bathroom-n", (X_CORR1, Y_BATH1_0 + CORNER_JAMB), (0, 1), (1, 0))
BED3 = Door("bedroom-se", (XL_WALL1 + .04, Y_BED3_0), (1, 0), (0, 1))
BATH2 = Door("bathroom-s", (X_BATH0 + CORNER_JAMB, Y_BATH2_1), (1, 0), (0, -1))
DOORS = (ENTRY, BED1, BED2, BATH1, BED3, BATH2)

# Main floor colours (kept from the supplied layout, softened)
C_UTILITY = "#DCD9D0"
C_BED = "#F2DED6"
C_KITCHEN = "#D7E9E7"
C_BATH = "#DEDDE8"
C_HALL = "#F2E6B7"
C_LIVING = "#F5E2CB"

# Title/config
ASSETS = []
def add(s): ASSETS.append(s)

def txt(x, y, txt, size=12, weight=500, fill=INK, anchor="start", ls=0.0,
      font=SANS, style="normal", opacity=1.0):
    return (f'<text x="{x:.2f}" y="{y:.2f}" font-family="{font}" font-size="{size}" '
            f'font-weight="{weight}" font-style="{style}" fill="{fill}" text-anchor="{anchor}" '
            f'letter-spacing="{ls}" opacity="{opacity}">{escape(str(txt))}</text>')

def L(x1, y1, x2, y2, stroke=INK, sw=1, opacity=1, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return (f'<line x1="{x1:.3f}" y1="{y1:.3f}" x2="{x2:.3f}" y2="{y2:.3f}" '
            f'stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}"{d}/>')

def R(x, y, w, h, fill="none", stroke="none", sw=1, rx=0, opacity=1):
    return (f'<rect x="{x:.3f}" y="{y:.3f}" width="{w:.3f}" height="{h:.3f}" rx="{rx}" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}"/>')

def PX(x): return OX + x * S
def PY(y): return OY + y * S

def metres(length):
    return f"{length:.2f} m"

def dh(x1, x2, y, label, size=13.5, ticks=6, above=True):
    """Horizontal dimension line (page coords)."""
    g = [L(x1, y, x2, y, INK, .9)]
    for x, direction in ((x1, 1), (x2, -1)):
        g.append(f'<path d="M{x:.2f},{y:.2f} l{direction*ticks:.1f},-{ticks*.42:.1f} l0,{ticks*.84:.1f} Z" fill="{INK}"/>')
        g.append(L(x, y - 4, x, y + 4, INK, .75))
    # label mask
    tw = len(label) * size * .58 + 12
    cy = y - 8 if above else y + size - 1
    g.append(R((x1+x2)/2 - tw/2, cy - size + 1, tw, size + 2, PAPER))
    g.append(txt((x1+x2)/2, cy, label, size, 600, INK, "middle"))
    return ''.join(g)

def dv(x, y1, y2, label, size=13.5, ticks=6, right=True):
    """Vertical dimension line with rotated label (page coords)."""
    g = [L(x, y1, x, y2, INK, .9)]
    for y, direction in ((y1, 1), (y2, -1)):
        g.append(f'<path d="M{x:.2f},{y:.2f} l-{ticks*.42:.1f},{direction*ticks:.1f} l{ticks*.84:.1f},0 Z" fill="{INK}"/>')
        g.append(L(x - 4, y, x + 4, y, INK, .75))
    tw = len(label) * size * .55 + 12
    cy = (y1 + y2) / 2
    if right:
        g.append(R(x - size + 2, cy - tw/2, size + 1, tw, PAPER))
        g.append(f'<text x="{x-size+3:.2f}" y="{cy:.2f}" transform="rotate(-90 {x-size+3:.2f} {cy:.2f})" '
                 f'text-anchor="middle" font-family="{SANS}" font-size="{size}" font-weight="600" fill="{INK}">{escape(label)}</text>')
    else:
        g.append(R(x - 1, cy - tw/2, size + 1, tw, PAPER))
        g.append(f'<text x="{x+size-1:.2f}" y="{cy:.2f}" transform="rotate(-90 {x+size-1:.2f} {cy:.2f})" '
                 f'text-anchor="middle" font-family="{SANS}" font-size="{size}" font-weight="600" fill="{INK}">{escape(label)}</text>')
    return ''.join(g)

# -----------------------------------------------------------------------------
# SHEET BACKGROUND & HEADER
# -----------------------------------------------------------------------------
add(R(0, 0, VW, VH, PAPER))
# faint paper rules
add(L(70, 188, 1130, 188, INK, 1.1))
add(L(70, 1586, 1130, 1586, INK, .9))
add(txt(70, 65, "RESIDENCE  /  REVISED LAYOUT", 12, 600, MUTED, ls=2.3))
add(txt(68, 141, "House Plan", 68, 400, INK, font=SERIF))
add(txt(71, 170, "Based on the supplied layout  ·  dimensions in metres  ·  approximate room areas", 14.6, 500, MUTED))
add(txt(1130, 70, "SHEET  H-01", 14, 700, INK, "end", ls=1.4))
add(txt(1130, 91, f"REV {REVISION}  /  DEC 2026", 10.5, 600, MUTED, "end", ls=1.4))
add(txt(1130, 141, "9 spaces  ·  1 level", 18, 500, INK, "end", font=SERIF))
add(R(70, 189, 63, 3, ACCENT))

# -----------------------------------------------------------------------------
# PLAN: floors
# -----------------------------------------------------------------------------
rooms = []
rooms.append(("utility", C_UTILITY, [(T, T), (XL_WALL1, T), (XL_WALL1, Y_UTILITY1), (T, Y_UTILITY1)]))
rooms.append(("bed1", C_BED, [(T, Y_BED1_0), (XL_WALL0, Y_BED1_0), (XL_WALL0, Y_BED1_1), (T, Y_BED1_1)]))
rooms.append(("bed2", C_BED, [(T, Y_BED2_0), (XL_WALL0, Y_BED2_0), (XL_WALL0, Y_BED2_1), (T, Y_BED2_1)]))
rooms.append(("living", C_LIVING, [(T, Y_LIVING_0), (XL_WALL0, Y_LIVING_0), (XL_WALL0, Y_LIVING_1), (T, Y_LIVING_1)]))
rooms.append(("kitchen", C_KITCHEN, [(XL_WALL1, T), (XR, T), (XR, Y_KITCHEN1), (XL_WALL1, Y_KITCHEN1)]))
rooms.append(("bath1", C_BATH, [(X_BATH0, Y_BATH1_0), (XR, Y_BATH1_0), (XR, Y_BATH1_1), (X_BATH0, Y_BATH1_1)]))
rooms.append(("bath2", C_BATH, [(X_BATH0, Y_BATH2_0), (XR, Y_BATH2_0), (XR, Y_BATH2_1), (X_BATH0, Y_BATH2_1)]))
rooms.append(("bed3", C_BED, [(XL_WALL1, Y_BED3_0), (XR, Y_BED3_0), (XR, Y_BED3_1), (XL_WALL1, Y_BED3_1)]))
# hall polygon: narrow between kitchen-bottom and bath wall, then opens west into living;
# it stops at the face of the bed-3 wall so the doorway threshold stays white.
hall_poly = [(XL_WALL1, Y_KITCHEN1), (X_CORR1, Y_KITCHEN1), (X_CORR1, Y_BATH2_1),
             (XL_WALL0, Y_BATH2_1), (XL_WALL0, Y_LIVING_0), (XL_WALL1, Y_LIVING_0)]
rooms.append(("hall", C_HALL, hall_poly))


def polygon_area(points):
    edges = zip(points, points[1:] + points[:1])
    return abs(fsum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in edges)) / 2


areas = {name: polygon_area(points) for name, _, points in rooms}

plan = []
plan.append(R(0, 0, W, H, INK))
plan.append(R(XL, T, XR - XL, H - 2*T, OPENING))
for name, col, pts in rooms:
    d = ' '.join(f'{x:.3f},{y:.3f}' for x,y in pts)
    plan.append(f'<polygon id="floor-{name}" points="{d}" fill="{col}" stroke="none"/>')

# -----------------------------------------------------------------------------
# PLAN: interior walls (drawn with voids for doors)
# -----------------------------------------------------------------------------
def wr(x0,y0,x1,y1,col=INK):
    assert x1 > x0 and y1 > y0, "Invalid wall extent or overlapping door gaps"
    plan.append(f'<rect x="{x0:.3f}" y="{y0:.3f}" width="{x1-x0:.3f}" height="{y1-y0:.3f}" fill="{col}"/>')

# horizontal walls, left rooms
wr(0, Y_UTILITY1, XL_WALL1, Y_BED1_0)
wr(0, Y_BED1_1, XL_WALL1, Y_BED2_0)
wr(0, Y_BED2_1, XL_WALL1, Y_LIVING_0)
# kitchen south wall, right of hall only
wr(X_CORR1, Y_KITCHEN1, W, Y_BATH1_0)
# bath1 / bath2
wr(X_CORR1, Y_BATH1_1, W, Y_BATH2_0)
# bath2 / bed3: three segments leaving hall→bed3 and bed3→bath2 doors
wr(XL_WALL0, Y_BATH2_1, BED3.span[0], Y_BED3_0)
wr(BED3.span[1], Y_BATH2_1, BATH2.span[0], Y_BED3_0)
wr(BATH2.span[1], Y_BATH2_1, W, Y_BED3_0)

# vertical walls between left rooms and kitchen, hall or bedroom SE
# starts under utility bottom, stops at bedroom1 door, resumes etc.
wr(XL_WALL0, Y_UTILITY1, XL_WALL1, BED1.span[0])
wr(XL_WALL0, BED1.span[1], XL_WALL1, BED2.span[0])
wr(XL_WALL0, BED2.span[1], XL_WALL1, Y_LIVING_0)
wr(XL_WALL0, Y_BED3_0, XL_WALL1, Y_BED3_1)      # living / bedroom 3

# vertical wall between hall and bath block
wr(X_CORR1, Y_KITCHEN1, X_BATH0, Y_BATH1_0)     # tiny return at kitchen wall
wr(X_CORR1, Y_BATH1_0, X_BATH0, BATH1.span[0])
wr(X_CORR1, BATH1.span[1], X_BATH0, Y_BATH2_1)

# -----------------------------------------------------------------------------
# PLAN: windows in the outer walls
# -----------------------------------------------------------------------------
def win_h(x1, x2, y0, t=T, npanes=2):
    g = []
    # clear the solid wall at the opening
    g.append(R(x1, y0, x2 - x1, t, OPENING))
    # white frame, pale glass, centre mullions
    g.append(f'<rect x="{x1:.3f}" y="{y0+.012:.3f}" width="{x2-x1:.3f}" height="{t-.024:.3f}" fill="#F6F3EB" stroke="#4A5348" stroke-width=".032"/>')
    g.append(f'<rect x="{x1+.055:.3f}" y="{y0+.039:.3f}" width="{x2-x1-.110:.3f}" height="{t-.078:.3f}" fill="#CBDAD5"/>')
    for i in range(1, npanes):
        mx = x1 + (x2-x1) * i / npanes
        g.append(L(mx, y0 + .040, mx, y0 + t - .040, "#4A5348", .025))
    # a small centre latch tick for the main two-pane look
    g.append(L((x1+x2)/2 - .07, y0 + t/2, (x1+x2)/2 + .07, y0 + t/2, "#6A796E", .012, .92))
    # very light reveal lines on the room side
    g.append(L(x1 + .03, y0 + t - .004, x2 - .03, y0 + t - .004, "#677166", .009, .7))
    return ''.join(g)

# top wall: utility window, kitchen window
plan.append(win_h(0.73, 1.91, 0, npanes=2))
plan.append(win_h(4.74, 5.92, 0, npanes=2))
# bottom wall: living window (three lights), bedroom 3 window
plan.append(win_h(0.24, 3.23, H - T, npanes=3))
plan.append(win_h(4.14, 5.92, H - T, npanes=2))

# -----------------------------------------------------------------------------
# PLAN: hinged doors (quarter-circle swing symbols)
# -----------------------------------------------------------------------------
def door(spec):
    hx, hy = spec.hinge
    ex, ey = spec.point(spec.opens)
    lx, ly = spec.point(spec.along)
    lo, _ = spec.span
    g = [f'<g id="door-{spec.name}">']
    # White threshold across the full wall thickness, including Bedroom SE.
    if spec.along[0]:
        wall_top = 0 if spec is ENTRY else Y_BATH2_1
        g.append(R(lo, wall_top, DOOR_WIDTH, T, OPENING))
    else:
        g.append(R(hx, lo, T, DOOR_WIDTH, OPENING))
    if spec is ENTRY:
        g.append(L(hx, T, lx, T, "#6C6B5A", .012, .8))
    g.append(f'<path d="M {hx:.3f} {hy:.3f} L {ex:.3f} {ey:.3f}" fill="none" stroke="#3F473F" stroke-width=".042" stroke-linecap="round"/>')
    g.append(f'<path d="M {ex:.3f} {ey:.3f} A {DOOR_WIDTH:.3f} {DOOR_WIDTH:.3f} 0 0 {spec.sweep} {lx:.3f} {ly:.3f}" fill="none" stroke="#6D7368" stroke-width=".022" opacity=".95"/>')
    g.append(f'<circle cx="{hx:.3f}" cy="{hy:.3f}" r=".030" fill="{INK}"/>')
    g.append('</g>')
    return ''.join(g)

plan.extend(door(spec) for spec in DOORS)

# -----------------------------------------------------------------------------
# PAGE COMPOSITION: plan transformed into page units
# -----------------------------------------------------------------------------
add(f'<g id="plan" transform="translate({OX} {OY}) scale({S})">' + ''.join(plan) + '</g>')

# -----------------------------------------------------------------------------
# ROOM LABELS
# -----------------------------------------------------------------------------
def roomlabel(cx, cy, name, key, size=17.5, asize=11.2, ls=1.5, area_offset=19):
    add(txt(PX(cx), PY(cy) - 2, name, size, 700, INK, "middle", ls=ls))
    add(txt(PX(cx), PY(cy) + area_offset, f"{areas[key]:.1f} m²", asize, 600, MUTED, "middle", ls=.4))

left_mid = (XL + XL_WALL0) / 2
right_mid = (XL_WALL1 + XR) / 2
bath_mid = (X_BATH0 + XR) / 2
roomlabel((XL + XL_WALL1) / 2, .80, "UTILITY", "utility", 18.5, 11.3)
roomlabel(left_mid, 3.35, "BEDROOM · NW", "bed1", 17.0, 11.3, 1.0)
roomlabel(left_mid, 6.95, "BEDROOM · W", "bed2", 17.0, 11.3, 1.0)
roomlabel(left_mid, 11.55, "LIVING", "living", 19.0, 11.3)
roomlabel(right_mid, 3.15, "KITCHEN", "kitchen", 19.0, 11.3)
roomlabel(bath_mid + .165, 8.12, "BATH · N", "bath1", 12.8, 9.4, 1.0)
roomlabel(bath_mid, 9.43, "BATH · S", "bath2", 13.5, 9.6, 1.1)
roomlabel(right_mid, 12.85, "BEDROOM · SE", "bed3", 17.0, 11.3, 1.0)
roomlabel((XL_WALL1 + X_CORR1) / 2, 9.22, "HALLWAY", "hall", 10.0, 9.2, .4, 13)

# -----------------------------------------------------------------------------
# DIMENSION CHAINS (page coords)
# -----------------------------------------------------------------------------
# top: continuous clear span where there is no divider
topY = OY - 70
add(dh(PX(XL), PX(XR), topY, metres(XR - XL), 15))
add(txt(PX(W/2), topY - 23, "CLEAR INTERNAL WIDTH", 9.8, 600, MUTED, "middle", ls=1.3))
for xx in (XL, XR):
    add(L(PX(xx), topY + 5, PX(xx), OY - 4, INK, .55, .65))

# bottom: clear width of each half, then total external width
baseB = PY(H)
add(dh(PX(XL), PX(XL_WALL0), baseB + 37, metres(XL_WALL0 - XL), 14.3, ticks=3))
add(dh(PX(XL_WALL1), PX(XR), baseB + 37, metres(XR - XL_WALL1), 14.3, ticks=3))
add(dh(PX(0), PX(W), baseB + 73, metres(W), 15.2))
for xx in (XL, XL_WALL0, XL_WALL1, XR):
    add(L(PX(xx), baseB + 4, PX(xx), baseB + 33, INK, .55, .65))
for xx in (0, W):
    add(L(PX(xx), baseB + 4, PX(xx), baseB + 69, INK, .55, .65))
add(txt(PX(W/2), baseB + 102, "OVERALL EXTERNAL WIDTH", 9.8, 600, MUTED, "middle", ls=1.3))

# left: clear room depths, then no overall (overall is shown at right, as supplied)
lx = OX - 47
for y0, y1 in ((Y_UTILITY0, Y_UTILITY1), (Y_BED1_0, Y_BED1_1),
               (Y_BED2_0, Y_BED2_1), (Y_LIVING_0, Y_LIVING_1)):
    add(dv(lx, PY(y0), PY(y1), metres(y1 - y0), 13.7, right=True))
    for yy in (y0, y1):
        add(L(lx - 4, PY(yy), OX - 3, PY(yy), INK, .55, .65))

# Right: show the full kitchen run as one unbroken clear depth.
rx = OX + W*S + 42
for y0, y1 in ((Y_KITCHEN0, Y_KITCHEN1), (Y_BATH1_0, Y_BATH1_1),
               (Y_BATH2_0, Y_BATH2_1), (Y_BED3_0, Y_BED3_1)):
    add(dv(rx, PY(y0), PY(y1), metres(y1 - y0), 13.3, right=False))
    for yy in (y0, y1):
        add(L(PX(W) + 3, PY(yy), rx + 4, PY(yy), INK, .55, .65))
# overall depth, outside right chain
add(dv(rx + 42, PY(0), PY(H), metres(H), 15.0, right=False))
for yy in (0, H):
    add(L(PX(W) + 3, PY(yy), rx + 42, PY(yy), INK, .55, .65))

# -----------------------------------------------------------------------------
# RIGHT RAIL: room schedule / key dimensions / legend / notes
# -----------------------------------------------------------------------------
railx = 858
raily = 227
railw = 272
add(txt(railx, raily + 10, "ROOM SCHEDULE", 13, 700, INK, ls=1.8))
add(txt(1130, raily + 10, "CLEAR AREA", 10.3, 600, MUTED, "end", ls=1.2))
add(L(railx, raily + 23, 1130, raily + 23, INK, .8))
schedule = [
    ("Utility", "utility"), ("Kitchen", "kitchen"), ("Bedroom · NW", "bed1"),
    ("Bedroom · W", "bed2"), ("Bathroom · N", "bath1"), ("Bathroom · S", "bath2"),
    ("Hallway", "hall"), ("Living", "living"), ("Bedroom · SE", "bed3"),
]
y = raily + 50
for name, key in schedule:
    add(txt(railx, y, name, 13.1, 500, INK))
    add(txt(1130, y, f"{areas[key]:.1f} m²", 13.1, 600, INK, "end"))
    add(L(railx, y + 10, 1130, y + 10, "#D9D5CA", .55))
    y += 29.5
# total
add(L(railx, y + 4, 1130, y + 4, INK, 1.0))
add(txt(railx, y + 29, "TOTAL  ≈", 12.4, 700, INK, ls=1.1))
total_area = fsum(areas.values())
add(txt(1130, y + 29, f"{total_area:.1f} m²", 20, 700, INK, "end"))
add(txt(1130, y + 47, f"≈ {total_area / .3048**2:,.0f} sq ft", 10.5, 600, MUTED, "end"))
add(txt(railx, y + 63, "Total uses unrounded room areas.", 10.2, 500, MUTED))

# key dimensions
ky = y + 108
add(txt(railx, ky, "KEY DIMENSIONS", 13, 700, INK, ls=1.8))
add(L(railx, ky + 13, 1130, ky + 13, INK, .8))
kd = [("Overall exterior", f"{W:.2f} × {H:.2f} m"), ("Clear interior width at top", metres(XR - XL)),
      ("Left / right clear widths", f"{metres(CLEAR_HALF)} each"),
      ("Wall thickness", f"{T*1000:.0f} mm (assumed)"),
      ("Hall clear width (narrow)", metres(X_CORR1 - XL_WALL1)),
      ("Door width", f"{DOOR_WIDTH*1000:.0f} mm · all {len(DOORS)}")]
yy = ky + 37
for a,b in kd:
    add(txt(railx, yy, a, 11.8, 500, MUTED))
    add(txt(1130, yy, b, 11.8, 600, INK, "end"))
    yy += 21

# legend
ly = yy + 35
add(txt(railx, ly, "LEGEND", 13, 700, INK, ls=1.8))
add(L(railx, ly + 13, 1130, ly + 13, INK, .8))
gy = ly + 38
# wall
add(R(railx, gy - 9, 30, 9, INK))
add(txt(railx + 43, gy, "wall", 11.4, 500, INK))
# door
add(f'<path d="M {railx} {gy+28} L {railx} {gy+9} M {railx} {gy+9} A 19 19 0 0 1 {railx+19} {gy+28}" fill="none" stroke="{INK}" stroke-width="1.4"/>')
add(txt(railx + 43, gy + 26, "hinged door", 11.4, 500, INK))
# window
add(R(railx, gy + 48, 30, 8, "#CBDAD5", "#4A5348", .9))
add(L(railx + 15, gy + 48, railx + 15, gy + 56, "#4A5348", .9))
add(txt(railx + 43, gy + 56, "window", 11.4, 500, INK))
# scale colour chips skipped

# notes
ny = gy + 108
add(txt(railx, ny, "NOTES", 13, 700, INK, ls=1.8))
add(L(railx, ny + 13, 1130, ny + 13, INK, .8))
notes = [
    f"Equal halves: {metres(CLEAR_HALF)} clear on each side.",
    f"With three {T*1000:.0f} mm walls, total width is {metres(W)}.",
    "The source’s 1.42 m and 5.31 m dimensions",
    f"form one continuous {metres(KITCHEN_DEPTH)} kitchen depth.",
    "Clear areas exclude walls and doorway recesses.",
    "",
    f"Bath N, Bath S and Bedroom W: {CORNER_JAMB*1000:.0f} mm",
    "from the inside corner to the opening edge.",
    "",
    "Wall thickness and opening positions are modeled.",
    "Verify dimensions and openings on site.",
]
yy = ny + 34
for line in notes:
    add(txt(railx, yy, line, 10.6, 500, MUTED))
    yy += 17.5

# -----------------------------------------------------------------------------
# SCALE BAR & FOOTER
# -----------------------------------------------------------------------------
sbx = OX
sby = 1459
add(txt(sbx, sby - 15, "GRAPHIC SCALE", 10, 700, MUTED, ls=1.4))
# 0..5 m with segments 0-1,1-2,2-5
parts_m = [(0,1),(1,2),(2,5)]
for i,(a,b) in enumerate(parts_m):
    xx = sbx + a*S; ww = (b-a)*S
    add(R(xx, sby, ww, 10, INK if i%2==0 else PAPER, INK, .75))
    add(L(xx, sby-4, xx, sby+15, INK, .75))
for m in [1,2,5]:
    add(txt(sbx + m*S, sby + 29, f"{m} m", 10.5, 600, INK, "middle"))
add(txt(sbx, sby + 29, "0", 10.5, 600, INK, "middle"))
# tiny scale note
add(txt(sbx + 5*S + 30, sby + 13, "Use the dimensions, not the printed scale.", 10.5, 500, MUTED))

# Footer
add(txt(70, 1624, f"HOUSE PLAN  ·  SHEET H-01  ·  REV {REVISION}  ·  DECEMBER 2026", 11.2, 700, INK, ls=1.3))
add(txt(1130, 1624, "RECREATED LAYOUT  /  NOT FOR CONSTRUCTION", 10.4, 600, MUTED, "end", ls=1.2))

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VW} {VH}" width="{VW}" height="{VH}">'
       + ''.join(ASSETS) + '</svg>')
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(svg, encoding="utf-8")
# print-friendly self-contained HTML for raster/PDF export
html = f'''<!doctype html><html><head><meta charset="utf-8"><title>House Plan — HD</title>
<style>@page{{size:297mm 420mm;margin:0}}html,body{{margin:0;padding:0;width:{VW}px;height:{VH}px;background:{PAPER};overflow:hidden}}svg{{display:block;width:100%;height:100%}}@media print{{html,body{{width:297mm;height:420mm}}}}</style></head>
<body>{svg}</body></html>'''
work = ROOT / "work"
work.mkdir(exist_ok=True)
(work / "house-plan.html").write_text(html, encoding="utf-8")
print("Wrote", OUT.relative_to(ROOT), len(svg), "chars")
