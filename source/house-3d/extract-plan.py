"""Translate the dimensioned plan SVG into the 3D shell's metre coordinates."""
import json
import math
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
SVG = '{http://www.w3.org/2000/svg}'
root = ET.parse(ROOT / 'deliverables/House_Plan_HD.svg').getroot()
plan = root.find(f"{SVG}g[@id='plan']")
assert plan is not None


def rect(node):
    return [float(node.get(k)) for k in ('x', 'y', 'width', 'height')]


elements = list(plan)
outer, inner = map(rect, elements[:2])
walls = [rect(e) for e in elements[2:] if e.tag == SVG + 'rect' and e.get('fill') == elements[0].get('fill')]
windows = [rect(e) for e in elements[2:] if e.tag == SVG + 'rect' and e.get('fill') == elements[1].get('fill')]
rooms = [dict(id=e.get('id').removeprefix('floor-'), polygon=[[float(x) for x in p.split(',')] for p in e.get('points').split()])
         for e in elements if e.tag == SVG + 'polygon']
doors = []
for e in elements:
    if e.tag != SVG + 'g' or not e.get('id', '').startswith('door-'):
        continue
    a, b = [p.get('d').split() for p in e.findall(SVG + 'path')]
    hinge = list(map(float, a[1:3])); tip = list(map(float, a[-2:])); latch = list(map(float, b[-2:]))
    threshold = rect(e.find(SVG + 'rect'))
    assert math.isclose(math.dist(hinge, latch), .81) and math.isclose(math.dist(hinge, tip), .81)
    doors.append(dict(id=e.get('id').removeprefix('door-'), hinge=hinge, tip=tip, latch=latch, threshold=threshold))

assert len(rooms) == 9 and len(doors) == 6 and len(windows) == 4
assert outer == [0, 0, 6.85, 14.95], 'Rev C dimensions changed; update furniture layouts before building'
assert any((e.text or '').startswith('REV C') for e in root.findall(SVG + 'text')), 'Expected Revision C plan'
out = ROOT / 'work/house-3d-plan.json'
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(dict(outer=outer, inner=inner, walls=walls, windows=windows, rooms=rooms, doors=doors)), encoding='utf-8')
print(f'Imported {len(rooms)} floor zones, {len(doors)} doors and {len(windows)} windows from the Rev C drawing')
