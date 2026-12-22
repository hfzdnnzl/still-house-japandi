#!/usr/bin/env python3
"""Kitchen 20 x 22 ft floor plan from the Dapur View 2 PDF (L-shaped)."""
from pathlib import Path
from math import cos, sin, pi
import html

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "work" / "floor-plan-20x22.html"
CVW, CVH = 1800, 3000
ft, inch = 0.3048, 0.0254
W, L, H = 10 * ft, 22 * ft, 12 * ft
CAB, CT = 24 * inch, 25.2 * inch
BASE_TOP, CTOP_Y = 0.88, 0.92
TOP_W, NOOK_X0 = 7 * ft, 7 * ft
WIN_X0, WIN_X1 = 4.4 * ft - 2 * ft, 4.4 * ft + 2 * ft
WIN_Y0 = CTOP_Y + ft
SINK_X, SINK_HW = 4.4 * ft, 33 * inch / 2
SINK_Z0 = L - CT + 0.085
SINK_Z1 = SINK_Z0 + 0.43
RANGE_Z0 = 22 * ft - (2 * ft + 27 * inch + 30 * inch)
RANGE_Z1 = RANGE_Z0 + 30 * inch
RANGE_ZC = (RANGE_Z0 + RANGE_Z1) / 2
FRIDGE_Z0, FRIDGE_Z1, FRIDGE_ZC = 10 * ft, 13 * ft, 11.5 * ft
ISLAND_Z0, ISLAND_Z1 = 8 * ft, 10 * ft
ISLAND_BZ0, ISLAND_BZ1 = 4 * ft, 5 * ft
DOOR_X0, DOOR_X1 = 7 * ft, 10 * ft

S, PX0, PY0 = 300.0, 445.0, 325.0

def X(x): return PX0 + (W - x) * S
def Y(z): return PY0 + (L - z) * S
def f(v): return f"{v:.1f}"

C = dict(paper="#F4EFE6", ink="#293229", ink2="#526055", muted="#777C72", oak="#D8BF9C",
         oakLight="#E8D9C1", oakDark="#9B7F5D", cream="#FAF6EF", tile="#EFE7DA",
         floor="#E7DED0", grid="#D5C8B6", bronze="#4B4034", steel="#CFD3D0",
         steelDark="#9CA3A2", charcoal="#2B2B28", clay="#A56850", sage="#8B9B84")

def poly(points, fill, stroke="none", sw=2, extra=""):
    p = " ".join(f"{x:.1f},{y:.1f}" for x, y in points)
    return f'<polygon points="{p}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" {extra}/>'
def rect(x, y, w, h, fill, stroke="none", sw=2, rx=0, extra=""):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'
def line(x1, y1, x2, y2, stroke, sw=2, extra=""):
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'
def circle(cx, cy, r, fill, stroke="none", sw=2, extra=""):
    return f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>'
def text(x, y, s, size=16, fill=None, weight="400", anchor="start", ls=0, family="Avenir Next, Helvetica Neue, Arial, sans-serif", extra=""):
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{family}" font-size="{size}" font-weight="{weight}" '
            f'fill="{fill or C["ink"]}" text-anchor="{anchor}" letter-spacing="{ls}" {extra}>{html.escape(s)}</text>')
def rot(x, y, s, angle, **kw):
    return f'<g transform="translate({x:.1f},{y:.1f}) rotate({angle})">' + text(0, 0, s, **kw) + "</g>"
def wrect(x0, x1, z0, z1, fill, stroke="none", sw=2, rx=0, extra=""):
    return rect(X(x1), Y(z1), (x1 - x0) * S, (z1 - z0) * S, fill, stroke, sw, rx, extra)
def marker(n, x, y, overhead=False, r=16):
    if overhead:
        return circle(x, y, r, C["paper"], C["oakDark"], 2.1, 'stroke-dasharray="4 4"') + text(x, y + 5.2, f"{n:02d}", 13.5, weight="700", anchor="middle")
    return circle(x, y, r, C["ink"]) + text(x, y + 5.2, f"{n:02d}", 13.5, C["cream"], weight="700", anchor="middle")
def arrow(x1, y1, x2, y2, color, sw=1.5, head=7, both=True):
    out = [line(x1, y1, x2, y2, color, sw)]
    import math
    def h(x, y, dx, dy):
        a = math.atan2(dy, dx)
        return poly([(x, y), (x + head * cos(a + math.radians(150)), y + head * sin(a + math.radians(150))),
                     (x + head * cos(a - math.radians(150)), y + head * sin(a - math.radians(150)))], color, "none", 0)
    out.append(h(x2, y2, x2 - x1, y2 - y1))
    if both: out.append(h(x1, y1, x1 - x2, y1 - y2))
    return "".join(out)
def dim_h(x1, x2, y, label, size=13.5, color=None, bg=True):
    color = color or C["ink2"]; cx = (x1 + x2) / 2
    w = len(label) * size * 0.53
    return (line(x1, y - 7, x1, y + 7, color, 1.4) + line(x2, y - 7, x2, y + 7, color, 1.4)
            + arrow(x1, y, x2, y, color, 1.4, 6)
            + (rect(cx - w / 2, y - size - 6, w, size + 5, C["paper"]) if bg else "")
            + text(cx, y - 7, label, size, color, weight="600", anchor="middle", ls=0.4))
def dim_v(x, y1, y2, label, size=13.5, color=None):
    color = color or C["ink2"]; cy = (y1 + y2) / 2
    return (line(x - 7, y1, x + 7, y1, color, 1.4) + line(x - 7, y2, x + 7, y2, color, 1.4)
            + arrow(x, y1, x, y2, color, 1.4, 6)
            + f'<g transform="translate({x+21:.1f},{cy:.1f}) rotate(-90)">'
            + rect(-len(label) * size * 0.28, -size - 5, len(label) * size * 0.56, size + 5, C["paper"])
            + text(0, -5, label, size, color, weight="600", anchor="middle", ls=0.4) + "</g>")

parts = []
a = parts.append
CVW, CVH = 1900, 3050
S, PX0, PY0 = 260.0, 150.0, 380.0
WT = 20 * ft
WZ0 = 17 * ft
WIN_X0, WIN_X1 = 1.5 * ft, 5.5 * ft
SINK_X = 3.5 * ft
DOOR_X0, DOOR_X1 = 11.1 * ft, 13.6 * ft
ENTRY_X0, ENTRY_X1 = 7 * ft, 10 * ft
RANGE_Z0 = L - (2 * ft + 27 * inch + 30 * inch)
RANGE_Z1 = RANGE_Z0 + 30 * inch
RANGE_ZC = (RANGE_Z0 + RANGE_Z1) / 2
ISLAND_Z0, ISLAND_Z1 = 8 * ft, 10 * ft
RICE_Z, AIR_Z = 14.50 * ft, 13.10 * ft

def X(x): return PX0 + (WT - x) * S
def Y(z): return PY0 + (L - z) * S

a(rect(0, 0, CVW, CVH, C["paper"]))
a(rect(0, 0, 18, CVH, C["ink"]))
a(rect(18, 0, 6, CVH, C["oakDark"]))

# ---------- header ----------
a(text(86, 62, "INTERIOR DESIGN STUDY   /   JAPANDI   /   KITCHEN 20 × 22 FT", 14, C["ink2"], "600", ls=2.6))
a(text(82, 145, "Kitchen, 20 × 22 ft", 82, C["ink"], "500", ls=-1.8, family="Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"))
a(text(87, 188, "KITCHEN  ·  L-SHAPED LAYOUT  ·  270 SQ FT / 25.1 M²  ·  12'-0\" CEILING  ·  REDRAWN FROM DAPUR VIEW 2", 14.2, C["ink2"], "600", ls=1.4))
a(line(86, 218, 1814, 218, C["ink"], 1.4))
a(line(86, 218, 300, 218, C["oakDark"], 4.5))
a(rect(1402, 46, 412, 146, C["ink"], rx=4))
a(text(1428, 76, "JAPANDI  /  MEASURED PLAN 02", 12.0, C["oak"], "600", ls=2.0))
a(text(1428, 118, "20'-0\" × 22'-0\"", 36, C["cream"], "500", family="Iowan Old Style, Palatino, Georgia, serif"))
a(text(1428, 151, "270 SQ FT  ·  25.1 M²", 17.5, C["cream"], "500", ls=1.5))
a(text(1428, 175, "KITCHEN + DINING + LAUNDRY WING", 10.5, C["oak"], "600", ls=1.2))

# ---------- L-shaped floor ----------
shape = [(X(0), Y(L)), (X(WT), Y(L)), (X(WT), Y(WZ0)), (X(W), Y(WZ0)), (X(W), Y(0)), (X(0), Y(0))]
a(poly([(x + 11, y + 13) for x, y in shape], "#D8CDBC", "none", 0, 'opacity="0.55"'))
a(poly(shape, C["floor"], C["ink"], 2.2))
clip_pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in shape)
a(f'<defs><clipPath id="lclip"><polygon points="{clip_pts}"/></clipPath></defs>')
a('<g clip-path="url(#lclip)">')
for i in range(1, 11):
    xx = X(i * .6)
    a(line(xx, Y(L), xx, Y(0), C["grid"], 1, 'opacity="0.8"'))
for i in range(1, 12):
    yy = Y(i * .6)
    a(line(X(WT), yy, X(0), yy, C["grid"], 1, 'opacity="0.8"'))
a('</g>')

# ---------- walls ----------
a(line(X(0), Y(L), X(WT), Y(L), C["ink"], 16))
a(line(X(0), Y(L), X(0), Y(0), C["ink"], 16))
a(line(X(0), Y(0), X(ENTRY_X0), Y(0), C["ink"], 16))
a(line(X(ENTRY_X1), Y(0), X(W), Y(0), C["ink"], 16))
a(line(X(W), Y(0), X(W), Y(WZ0), C["ink"], 16))
a(line(X(W), Y(WZ0), X(WT), Y(WZ0), C["ink"], 16))
a(line(X(WT), Y(WZ0), X(WT), Y(L), C["ink"], 16))
# erase wall bands at the three openings
a(rect(min(X(WIN_X0), X(WIN_X1)), Y(L) - 11, abs(X(WIN_X0) - X(WIN_X1)), 22, C["paper"]))
a(rect(min(X(DOOR_X0), X(DOOR_X1)), Y(L) - 11, abs(X(DOOR_X0) - X(DOOR_X1)), 22, C["paper"]))
a(rect(min(X(ENTRY_X0), X(ENTRY_X1)), Y(0) - 9, abs(X(ENTRY_X0) - X(ENTRY_X1)), 18, C["paper"]))
# window: two panes and a centre mullion
a(rect(X(WIN_X1), Y(L) - 10, (WIN_X1 - WIN_X0) * S, 20, C["paper"]))
a(line(X((WIN_X0 + WIN_X1) / 2), Y(L) - 8, X((WIN_X0 + WIN_X1) / 2), Y(L) + 8, C["ink"], 3))
a(line(X(WIN_X0), Y(L) - 8, X(WIN_X0), Y(L) + 8, C["ink"], 2.5))
a(line(X(WIN_X1), Y(L) - 8, X(WIN_X1), Y(L) + 8, C["ink"], 2.5))
# second window: north wall of the laundry wing, west of the door (x 14.8-18.8 ft)
wwx0, wwx1 = 14.8 * ft, 18.8 * ft
a(rect(min(X(wwx0), X(wwx1)), Y(L) - 9, abs(X(wwx0) - X(wwx1)), 18, C["paper"]))
a(rect(min(X(wwx0), X(wwx1)), Y(L) - 8, abs(X(wwx0) - X(wwx1)), 16, "#DCE7DD", C["ink"], 2.0))
a(line(X((wwx0 + wwx1) / 2), Y(L) - 8, X((wwx0 + wwx1) / 2), Y(L) + 8, C["ink"], 2.6))
a(line(X(wwx0), Y(L) - 8, X(wwx0), Y(L) + 8, C["ink"], 2.2))
a(line(X(wwx1), Y(L) - 8, X(wwx1), Y(L) + 8, C["ink"], 2.2))
# top door: closed shoji leaf in the opening + dashed swing into the wing
a(rect(X(DOOR_X1), Y(L) - 6, (DOOR_X1 - DOOR_X0) * S, 12, "#E8D7BD", C["oakDark"], 2.2, 2))
for i in range(1, 6):
    a(line(X(DOOR_X1) + i * (DOOR_X1 - DOOR_X0) * S / 6, Y(L) - 5, X(DOOR_X1) + i * (DOOR_X1 - DOOR_X0) * S / 6, Y(L) + 5, C["oakDark"], 1.2))
hx0, hy0 = X(DOOR_X0), Y(L)
r_door = (DOOR_X1 - DOOR_X0) * S
a(line(hx0, hy0, hx0, hy0 + r_door, C["oak"], 3, 'stroke-dasharray="7 6" opacity="0.6"'))
a(f'<path d="M {X(DOOR_X1):.1f} {hy0:.1f} A {r_door:.1f} {r_door:.1f} 0 0 0 {hx0:.1f} {hy0 + r_door:.1f}" fill="none" stroke="{C["oakDark"]}" stroke-width="1.6" stroke-dasharray="6 6" opacity="0.65"/>')
a(circle(hx0, hy0, 5, C["oakDark"]))
# south entrance: oak threshold + open leaf cue
a(rect(X(ENTRY_X1), Y(0) - 5, (ENTRY_X1 - ENTRY_X0) * S, 10, C["oakLight"], C["oakDark"], 1.8, 2))
a(text((X(ENTRY_X0) + X(ENTRY_X1)) / 2, Y(0) + 46, "E N T R A N C E", 14.0, C["ink2"], "700", "middle", 2.2))

# ---------- kitchen: north sink run, fridge, cooktop wall ----------
# top-run counter with real sink cut-out
a(wrect(0, 7 * ft, L - CT, L, C["cream"], C["ink"], 2.4, 4))
a(rect(X(SINK_X + SINK_HW), Y(SINK_Z1), (2 * SINK_HW) * S, (SINK_Z1 - SINK_Z0) * S, "#D7E0DC", C["ink"], 1.7, 10))
a(line(X(SINK_X), Y(SINK_Z0) + 4, X(SINK_X), Y(SINK_Z1) - 4, C["ink"], 1.8))
# sink drain circles
for dz in [(SINK_Z0 + SINK_Z1) / 2 + 0.11, (SINK_Z0 + SINK_Z1) / 2 - 0.11]:
    a(circle(X(SINK_X), Y(dz), 9, C["steel"], C["ink2"], 1.1))
# fridge
a(wrect(7 * ft, 10 * ft, L - 0.69, L - 0.02, "#D4D9D7", C["ink"], 2.2, 6))
a(line(X(7 * ft), Y(L - 0.69), X(7 * ft), Y(L - 0.02), C["ink"], 2.4))
a(text(X(8.5 * ft), Y(L - 0.30), "FRIDGE", 14.5, C["ink"], "700", "middle", 1.1))
a(text(X(8.5 * ft), Y(L - 0.30) + 22, "36″  ·  3′-0″", 10.5, C["ink2"], "600", "middle", .5))
a(text(X(6.0 * ft), Y(L - 0.28), "DW", 14.0, C["ink"], "700", "middle", 1.0))
a(text(X(6.0 * ft), Y(L - 0.28) + 21, "24″", 10.2, C["ink2"], "600", "middle", .5))
# cooktop wall counter
a(wrect(0, CT, ISLAND_Z1, L - CT, C["cream"], C["ink"], 2.3, 0))
a(wrect(0, CT, ISLAND_Z1, L, C["cream"], "none", 0, 0)) if False else None
# range
a(wrect(0, CAB, RANGE_Z0, RANGE_Z1, C["charcoal"], C["ink"], 2.2, 2))
for fx, fz in [(.20, RANGE_ZC + .215), (.45, RANGE_ZC + .215), (.20, RANGE_ZC - .215), (.45, RANGE_ZC - .215)]:
    a(circle(X(fx), Y(fz), 18, "none", C["steel"], 2.3))
    a(circle(X(fx), Y(fz), 10, "none", C["steel"], 1.3))
a(rot(X(.30), Y(RANGE_ZC) + 4, "INDUCTION 30″ + OVEN", -90, size=10.2, fill=C["cream"], weight="700", anchor="middle", ls=.6))
# hood above (dashed)
a(wrect(0, .56, RANGE_Z0 - .12, RANGE_Z1 + .12, "none", C["oakDark"], 1.5, 3, 'stroke-dasharray="4 4"'))
a(rot(X(.27), Y(RANGE_ZC) + 22, "HOOD ABOVE", -90, size=9.8, fill=C["oakDark"], weight="700", anchor="middle", ls=.5))
# rice cooker + air fryer on cooktop-wall counter (fronts face west in 3D; plan shows top footprints)
a(wrect(.17, .51, RICE_Z - .18, RICE_Z + .18, "#EFE7D7", C["ink"], 1.8, 12))
a(circle(X(.34), Y(RICE_Z), 29, C["cream"], C["ink"], 1.7)); a(circle(X(.34), Y(RICE_Z), 16, C["paper"], C["ink2"], 1.1))
a(text(X(.34), Y(RICE_Z) + 55, "RICE COOKER", 9.2, C["ink2"], "700", "middle", .1))
a(wrect(.15, .53, AIR_Z - .21, AIR_Z + .21, C["charcoal"], C["ink"], 1.7, 12))
a(wrect(.20, .48, AIR_Z - .14, AIR_Z + .14, "#4B4841", C["ink2"], 1.0, 6)); a(circle(X(.34), Y(AIR_Z), 8, C["bronze"]))
a(text(X(.34), Y(AIR_Z) + 58, "AIR FRYER", 9.2, C["ink2"], "700", "middle", .1))
# blender on sink-run end
a(circle(X(.34), Y(11.5 * ft), 36, C["cream"], C["ink"], 1.8)); a(circle(X(.34), Y(11.5 * ft), 18, C["paper"], C["ink2"], 1.2)); a(circle(X(.34), Y(11.5 * ft), 7, C["steelDark"]))
a(text(X(.34), Y(11.5 * ft) + 57, "BLENDER", 9.2, C["ink2"], "700", "middle", .1))
# Coway-style countertop water dispenser at the west end of the sink run
a(wrect(6.25 * ft - .17, 6.25 * ft + .17, L - .53, L - .19, "#F4F0E6", C["ink"], 1.8, 8))
a(rect(X(6.25 * ft + .13), Y(L - .23), .26 * S, .075 * S, C["blackGlass"] if "blackGlass" in C else C["charcoal"], rx=3))
a(text(X(6.25 * ft), Y(L - .35) + 66, "COWAY", 9.6, C["ink"], "700", "middle", .5))
# 24" microwave on a 4'-10" floating oak wall shelf (no upper cabinet), above the appliance counter
a(wrect(0, .40, 10.25 * ft, 15.05 * ft, "#EFE2CB", C["oakDark"], 1.5, 2, 'stroke-dasharray="5 4" opacity="0.85"'))
a(wrect(0, .40, 13.25 * ft - .30, 13.25 * ft + .30, "none", C["ink"], 1.8, 2))
a(rot(X(.20), Y(13.25 * ft), "24″ MICROWAVE ON OAK WALL SHELF", 90, size=8.8, fill=C["ink2"], weight="700", anchor="middle", ls=.2))
a(wrect(0, .40, 18.05 * ft, 20.0 * ft, "#EFE2CB", C["oakDark"], 1.5, 2, 'stroke-dasharray="5 4" opacity="0.85"'))
a(rot(X(.20), Y(19.02 * ft), "OAK SHELF ABOVE PREP", 90, size=8.4, fill=C["ink2"], weight="700", anchor="middle", ls=.2))

# ---------- peninsula ----------
a(wrect(0, 7 * ft, ISLAND_Z0, ISLAND_Z1, C["cream"], C["ink"], 2.4, 5))
a(wrect(.085, 6.92 * ft, 8.22 * ft, 9.78 * ft, "#DFC6A3", C["oakDark"], 1.5, 4))
for i in range(1, 53):
    xx = X(.085 + i * ((6.92 - .085) * ft / 53))
    a(line(xx, Y(9.78 * ft) + 4, xx, Y(8.22 * ft) - 4, C["oak"], 1.0, 'opacity="0.55"'))
a(text(X(3.5 * ft), Y(ISLAND_Z1) - 12, "REEDED WHITE-OAK PENINSULA  ·  7′-0″ × 2′-0″", 11.2, C["ink"], "700", "middle", .8))
# two stools
for sxw in [1.75 * ft, 5.25 * ft]:
    scx, scy = X(sxw), Y(ISLAND_Z0 - .1804)
    a(circle(scx, scy, 55, C["cream"], C["ink"], 2.0))
    a(circle(scx, scy, 39, C["paper"], "#C9BCA6", 1.2))
    a(f'<path d="M {scx-55:.1f} {scy + 12:.1f} A 56 56 0 0 0 {scx+55:.1f} {scy + 12:.1f}" fill="none" stroke="{C["ink"]}" stroke-width="7" stroke-linecap="round"/>')

# ---------- dining table against right wall, with banquette + 2 chairs ----------
TX, TZ = .755, .875
# banquette against south wall (replaces the two wall-side chairs)
a(wrect(.02, 1.58, .015, .55, "#E8DCC7", C["ink"], 2.0, 8))
a(wrect(.055, 1.545, .005, .155, "#F2EADB", C["ink2"], 1.2, 4))
for xx in [.52, 1.06]:
    a(line(X(xx), Y(.02), X(xx), Y(.155), C["oakDark"], 1.0))
# rug shifted with table
a(wrect(.0, 1.60, 0.0, 1.80, "#DFCAAB", C["oakDark"], 1.1, 6, 'opacity="0.95"'))
for i in range(1, 7):
    a(line(X(1.60) + 6, Y(i * .265), X(0.0) - 6, Y(i * .265), "#C9B18E", 1.0, 'opacity="0.55"'))
# table pushed to east/right wall
a(wrect(TX - .75, TX + .75, TZ - .43, TZ + .43, "#E7D2B1", C["ink"], 2.3, 16))
a(wrect(TX - .60, TX + .60, TZ - .15, TZ + .15, C["cream"], "#C7B79F", 1.0, 3))
for dx, dz in [(-.35, -.265), (.35, -.265), (.545, 0), (0, .265)]:
    a(circle(X(TX + dx), Y(TZ + dz), 20, C["paper"], C["ink"], 1.2))
    a(circle(X(TX + dx), Y(TZ + dz), 13, "none", C["oakDark"], 1.0))
a(circle(X(TX + .24), Y(TZ + .065), 20, "#B9AD9A", C["ink"], 1.2))
a(circle(X(TX), Y(TZ + .03), 11, C["cream"], C["ink"], 1.1))
for i in range(5):
    a(circle(X(TX) + (i - 2) * 10, Y(TZ + .03) + 34 - abs(i - 2) * 8, 7, "#8B9B84"))
# two north-side chairs (the west-end chair was moved here)
for sgn in [-1, 1]:
    ccx, ccy = X(TX + sgn * .36), Y(TZ + .66)
    a(f'<path d="M {ccx-58:.1f} {ccy-8:.1f} C {ccx-50:.1f} {ccy-67:.1f}, {ccx+50:.1f} {ccy-67:.1f}, {ccx+58:.1f} {ccy-8:.1f}" fill="none" stroke="#E7DBCA" stroke-width="18" stroke-linecap="round"/>')
    a(f'<ellipse cx="{ccx:.1f}" cy="{ccy:.1f}" rx="54" ry="49" fill="#F1E8D9" stroke="{C["ink"]}" stroke-width="2.2"/>')
    a(f'<ellipse cx="{ccx:.1f}" cy="{ccy:.1f}" rx="41" ry="36" fill="#F7F0E3" stroke="#CABDA8" stroke-width="1.3"/>')
a(text(X(.75), Y(1.66), "59″ × 34″ WHITE-OAK TABLE  ·  BANQUETTE FOR 2 + 2 CHAIRS  ·  JUTE RUG", 10.2, C["ink"], "700", "middle", .6))

# west aisle slat screen (dining side)
a(rect(X(W) + 4, Y(5.204), 11, (5.204 - 3.944) * S, C["oakDark"], rx=4))
a(rot(X(W) - 17, (Y(5.204) + Y(3.944)) / 2, "OAK SLAT SCREEN + ENSŌ ART", -90, size=9.8, fill=C["ink2"], weight="700", anchor="middle", ls=.5))

# ---------- utility / laundry wing — no base cabinets, counter or sink ----------
aW = WZ0
# washing machine at the west end, standing alone as in the sketch
a(wrect(WT - .62, WT - .005, aW + .02, aW + .80, "#E4E7E4", C["ink"], 2.0, 9))
a(circle(X(WT - .31), Y(aW + .41), 48, "none", C["ink"], 2.2)); a(circle(X(WT - .31), Y(aW + .41), 34, C["paper"], C["ink2"], 1.2))
a(text(X(WT - .31), Y(aW + .41) + 63, "WASHER", 10.6, C["ink"], "700", "middle", .9))
a(text(X(WT - .31), Y(aW + .41) + 78, "front faces east", 8.6, C["muted"], "600", "middle", .2))
# wall-mounted open shelves + peg rail moved to the WEST wall behind the washer (dashed overhead)
a(wrect(WT - .25, WT - .005, aW + .22, L - .22, "none", C["oakDark"], 1.3, 2, 'stroke-dasharray="4 4"'))
a(rot(X(WT - .30), Y(19.30 * ft), "OAK SHELVES + PEG RAIL ON WEST WALL", -90, size=9.6, fill=C["ink2"], weight="700", anchor="middle", ls=.3))
# clear open floor label
a(text(X(5.0 * ft), Y(19.55 * ft), "OPEN LAUNDRY FLOOR", 11.2, C["ink2"], "700", "middle", .8))
a(text(X(5.0 * ft), Y(19.55 * ft) + 19, "clear circulation + room for storage", 10.2, C["muted"], "500", "middle", .3))
# runner from the top door and doormat
a(wrect((DOOR_X0 + DOOR_X1) / 2 - .36, (DOOR_X0 + DOOR_X1) / 2 + .36, 5.216, 6.366, "#DFCAAB", C["oakDark"], 1.0, 3, 'opacity="0.8"'))
a(wrect(DOOR_X0 + .10, DOOR_X1 - .10, L - .64, L - .18, "#DFCAAB", C["oakDark"], 1.0, 3, 'opacity="0.75"'))

# relocated kitchen runner in front of fridge + sink run
a(wrect(1.55 - .95, 1.55 + .95, 5.42 - .37, 5.42 + .37, "#E4D0AF", C["oakDark"], 1.1, 4, 'opacity="0.9"'))
for i in range(1, 9):
    a(line(X(1.55 - .95) + 8, Y(5.42 - .37) + i * ((0.74) * S / 9), X(1.55 + .95) - 8, Y(5.42 - .37) + i * ((0.74) * S / 9), "#C9B18E", 1.0, 'opacity="0.5"'))

# dimension chains
a(dim_h(X(WT), X(0), 272, "20'-0\"  OVERALL WIDTH  ·  6,096 MM", 13.0))
a(dim_h(X(7 * ft), X(0), 324, "7'-0\"  SINK + DW RUN", 11.8))
a(dim_h(X(10 * ft), X(7 * ft), 324, "3'-0\"  FRIDGE", 11.8))
a(dim_h(X(WT), X(10 * ft), 324, "10'-0\"  UTILITY / LAUNDRY WING", 11.8))
a(dim_v(1752, Y(L), Y(ISLAND_Z1), "12'-0\"  TO PENINSULA  (AS SKETCHED)", 11.6))
a(dim_v(1752, Y(ISLAND_Z1), Y(ISLAND_Z0), "7'-0\" × 2'-0\"  PENINSULA", 11.0))
a(dim_v(1752, Y(ISLAND_Z0), Y(0), "8'-0\"  DINING ZONE", 11.6))
a(dim_v(1828, Y(L), Y(0), "22'-0\"  OVERALL DEPTH  ·  6,706 MM", 12.6))
a(dim_v(100, Y(WZ0), Y(L), "5'-0\"  UTILITY WING", 11.4))

# callouts
a(marker(1, 744, 512))
a(marker(2, 210, 704))
a(marker(3, 602, 720))
a(marker(4, 1032, 500))
a(marker(5, 1238, 520))
a(marker(6, X(SINK_X), 465))
a(marker(7, 1655, 780))
a(marker(8, 1662, 690, overhead=True))
a(marker(9, 1632, 1130))
a(marker(10, 1608, 986, overhead=True))
a(marker(11, 1550, 1418))
a(marker(12, X(TX) - 268, Y(1.62)))
a(marker(13, X(8.5 * ft), Y(0) - 30))
a(marker(14, X(W) + 45, Y(4.57)))
a(marker(15, 1600, 900, overhead=True))
a(marker(16, X(16.8 * ft), Y(L) + 42))

# ---------- legend ----------
a(line(86, 2254, 1814, 2254, C["oakDark"], 1.2))
a(text(86, 2302, "KEY TO THE PLAN", 20, C["ink"], "700", ls=1.8))
a(text(1814, 2302, "ALL DIMENSIONS IN FEET & INCHES / MILLIMETRES WHERE NOTED", 11.4, C["muted"], "600", "end", 1.0))
left = [
 ("01", "810 × 2040 mm shoji door in the north wall of the laundry wing (Dapur View 2: “Door”)."),
 ("02", "Washing machine at the west end (as sketched). No base cabinet or counter around it."),
 ("03", "Open laundry floor; wall-mounted oak shelves + peg rail moved to the WEST wall behind the washer."),
 ("04", "36″ fridge (3′-0″ wide in the elevation) at the west end of the north sink run."),
 ("05", "24″ integrated dishwasher immediately west of the sink base."),
 ("06", "33″ double-bowl sink in 36″ base; 4′-0″ two-pane window, 1′-0″ splash (elevation)."),
 ("07", "30″ induction range + built-in oven on the cooktop wall; prep on both sides."),
 ("08", "36″ plaster chimney hood with oak inlay, up to the 12′-0″ ceiling."),
]
right = [
 ("09", "Rice cooker + air fryer on the cooktop-wall counter just north of the peninsula (sketched)."),
 ("10", "24″ microwave on a raised 4′-10″ floating oak shelf above the rice cooker + air fryer; second shelf over the north prep. Blender at peninsula end; Coway dispenser at sink-run end."),
 ("11", "7′-0″ × 2′-0″ reeded white-oak peninsula attached to the cooktop wall + two stools (sketched)."),
 ("12", "Dining zone: table against east wall; three-pad banquette on south wall; two chairs on north side; jute rug, washi pendant."),
 ("13", "3′-0″ × 8′-0″ entrance opening at the lower-left (SW) of the dining strip; oak casing + slat lobby."),
 ("14", "Oak slat screen with framed ensō art on the west wall; round woven wall disc beside the table."),
 ("15", "Vertical-stack ivory kit-kat backsplash, honed limestone tops and pale oak fronts throughout."),
 ("16", "New 4′-0″ × 5′-8″ two-pane window in the laundry-wing north wall, west of the door, for daylight."),
]
def leg(num, txt, x, y):
    overhead = num in ("08", "10", "15")
    a(marker(int(num), x + 20, y - 6, overhead=overhead))
    a(text(x + 48, y, txt, 14.1, C["ink2"], "500", ls=.05))
for i, (num, txt) in enumerate(left): leg(num, txt, 86, 2348 + i * 40)
for i, (num, txt) in enumerate(right): leg(num, txt, 962, 2348 + i * 40)

# palette + footer
a(line(86, 2684, 1814, 2684, C["oakDark"], 1.2))
a(text(86, 2726, "PALETTE", 13.5, C["ink"], "700", ls=2.1))
pal = [("WHITE OAK", "#D8BF9C"), ("CREAM LACQUER", "#F8F3EA"), ("HONED LIMESTONE", "#D7CDBD"), ("IVORY KIT-KAT", "#EFE7DA"), ("WASHI PAPER", "#F4EAD8"), ("BLACKENED BRONZE", "#4B4034")]
px = 200
for name, col in pal:
    a(rect(px, 2706, 25, 25, col, "#A69680", 1, 4)); a(text(px + 35, 2725, name, 11.3, C["ink2"], "700", ls=.9)); px += 246
a(text(86, 2822, "Layer check: L-shaped footprint = 10′ × 22′ main strip + 10′ × 5′ laundry wing. Net floor area ≈ 270 sq ft / 25.1 m².", 13.2, C["ink2"]))
a(text(86, 2854, "Dapur View 2 key points: 20′ overall width × 22′ depth; 7′ sink/DW run; fridge at its left; cooktop on 12′ right wall; rice cooker + air fryer below range; 7′ × 2′ peninsula with two seats; dining table area; lower-left entrance; washer at far left.", 11.4, C["muted"]))
a(text(86, 2884, "Design additions: 24″ microwave on raised oak shelf above rice cooker + air fryer, second oak shelf above north prep, blender at peninsula end, Coway dispenser at sink-run end, laundry shelves + peg rail on west wall, new north-wall laundry window, dining table pushed to east wall with upholstered banquette on south wall + 2 chairs, jute rug, washi dining pendant and woven wall disc. Washer faces east; laundry floor clear; no upper cabinet at fridge.", 11.4, C["muted"]))
a(text(86, 2914, "Concept design only. Verify ceiling height, window, door, entrance and appliance clearances on site before ordering or building.", 11.4, C["muted"]))
a(text(1814, 2978, "JAPANDI KITCHEN  /  DAPUR VIEW 2  /  PLAN 02", 11.2, C["muted"], "700", anchor="end", ls=1.3))

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{CVW}" height="{CVH}" viewBox="0 0 {CVW} {CVH}" role="img" aria-label="Japandi kitchen floor plan from Dapur View 2, 20 by 22 feet L-shaped with laundry wing and dining area">
{"".join(parts)}
</svg>'''
HTML = f'''<!doctype html><html><head><meta charset="utf-8"><title>Kitchen — Dapur View 2 — Japan...</title>
<style>html,body{{margin:0;padding:0;background:{C["paper"]};}}svg{{display:block;}}</style></head><body>{svg}</body></html>'''
OUT.write_text(HTML, encoding="utf-8")
print(f"Wrote {OUT} ({len(HTML):,} chars)")
