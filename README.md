# Kitchen 20 × 22 ft — Japandi

**Live site:** [hfzdnnzl.github.io/kitchen-20x22-japandi](https://hfzdnnzl.github.io/kitchen-20x22-japandi/)
**Repository:** [github.com/hfzdnnzl/kitchen-20x22-japandi](https://github.com/hfzdnnzl/kitchen-20x22-japandi)

L-shaped kitchen from **Dapur View 2**: 10′-0″ × 22′-0″ main kitchen/dining strip plus 10′-0″ × 5′-0″ laundry wing. Net area ≈ 270 sq ft / 25.1 m². Ceiling 12′-0″ (3658 mm) is taken from the elevation in the supplied sketch.

![Kitchen — 20 × 22 ft](renders/02_kitchen_view.png)

## Layout

- **North wall, east → west:** 24″ corner cabinet → 36″ sink base with 33″ double-bowl sink → 24″ integrated dishwasher → 36″ fridge. Sink centre 1067 mm from the east wall; 4′-0″ white-framed four-pane window centred over it (two small transom panes over two tall panes), 1′-0″ splash.
- **Cooktop wall:** 30″ induction range + oven, 12′-0″ from the north wall to the peninsula; 27″ prep each side. 36″ plaster hood to the ceiling.
- **30″ range and hood:** hood underside, both oak wall-shelf tops and the microwave shelf are at **1700 mm AFF**.
- **24″ microwave:** sits on the raised floating oak shelf above the rice cooker + air fryer — **no microwave cabinet**. A second matching shelf is over the north prep counter. **No cabinet or wood cover above/around the fridge — it is freestanding.**
- **Small appliances:** rice cooker + air fryer on the cooktop-wall counter; blender near the peninsula; **Coway-style countertop water dispenser** at the west end of the sink run.
- **Peninsula:** 7′-0″ × 2′-0″ reeded white-oak top at 920 mm AFF, attached to the cooktop wall, with two stools.
- **Laundry wing:** open floor, no counter/sink/base cabinets. Washer at the west end, **front facing east**; oak wall shelves and peg rail above the washer on the **west wall**. No utility cabinetry.
- **Second window:** 4′-0″ × 5′-8″ **white-framed four-pane window** in the **north wall of the laundry wing, west of the shoji door** (x 4511–5730 mm); sill 1225 mm, head 2993 mm. Both windows have two small top transom panes over two tall panes, dark glass and a white frame. **The window sills and herb pots have been removed, and the handles now sit on the right-hand pane beside the central mullion.**
- **Jute mat:** relocated from the west aisle to the kitchen floor **in front of the fridge and sink run** — 1900 × 740 mm, x 600–2500, z 5050–5790 mm.
- **Shelf 2 over the north prep** extends all the way to the north wall (z 5501–6706 mm); both shelves top at 1700 AFF. Elevation A includes the full counter including the peninsula run.
- **Door and entrance:** shoji door **810 × 2040 mm** (81 × 204 cm) in the north laundry wall with its lever on the **right-hand stile**; open cased entrance 914 × 2438 mm at south-west of the dining strip.
- **Dining:** 1500 × 860 mm white-oak table pushed against the **east/right wall**, with a **three-pad upholstered banquette on the south wall** replacing the two wall-side chairs. **Two chairs on the north side** complete four seats. Jute rug and washi pendant move with the table. The round mirror and oak ledge/mantel on the south wall are removed; the two paper sconces remain.
- **Ceiling:** 12′-0″; downlights; washi pendants over peninsula and dining.

## Files

### Design deliverables

| File | Description |
|---|---|
| [`deliverables/Kitchen_20x22_Interactive.html`](deliverables/Kitchen_20x22_Interactive.html) | Single-file offline 3D viewer — 9 views |
| [`deliverables/Kitchen_20x22_Model.glb`](deliverables/Kitchen_20x22_Model.glb) | Editable glTF 2.0 model in metres |
| [`deliverables/Kitchen_20x22_Floor_Plan.png`](deliverables/Kitchen_20x22_Floor_Plan.png) | Annotated design floor plan |
| [`deliverables/Kitchen_20x22_Engineering_Drawing.pdf`](deliverables/Kitchen_20x22_Engineering_Drawing.pdf) | **Three-sheet measured drawing (A3 landscape, PDF)** |
| [`deliverables/Kitchen_20x22_Engineering_Drawing_Sheet1.png`](deliverables/Kitchen_20x22_Engineering_Drawing_Sheet1.png) | Dimensioned plan — sheet 1 preview |
| [`deliverables/Kitchen_20x22_Engineering_Drawing_Sheet2.png`](deliverables/Kitchen_20x22_Engineering_Drawing_Sheet2.png) | East / cooktop wall elevation — sheet 2 preview |
| [`deliverables/Kitchen_20x22_Engineering_Drawing_Sheet3.png`](deliverables/Kitchen_20x22_Engineering_Drawing_Sheet3.png) | North wall elevation — sheet 3 preview |

### Renders

[`renders/01_overview.png`](renders/01_overview.png) · [`02_kitchen_view.png`](renders/02_kitchen_view.png) · [`03_cooktop_hood.png`](renders/03_cooktop_hood.png) · [`04_appliances.png`](renders/04_appliances.png) · [`05_island_seating.png`](renders/05_island_seating.png) · [`06_dining_zone.png`](renders/06_dining_zone.png) · [`07_laundry_utility.png`](renders/07_laundry_utility.png) · [`08_entrance.png`](renders/08_entrance.png) · [`09_top_plan.png`](renders/09_top_plan.png)

### Engineering drawing notes

- **Sheet 1 (K-101/1)** — **orthographic top view rendered directly from the 3D model**, with opening tags W1/W2/D1/D2, overall 6096 × 6706 mm dimensions and a full dimension schedule.
- **Sheet 2 (K-101/2)** — **orthographic east / cooktop wall elevation from the 3D model**, with levels, range/hood/shelf positions and notes.
- **Sheet 3 (K-101/3)** — **orthographic north wall elevation from the 3D model**, with opening schedule, window description and notes.
- All three sheets use views generated from the same 3D scene as the renders — not schematic diagrams.
- **Not for construction.** These are measured concept general-arrangement drawings from the 3D model; field-verify all dimensions, walls, openings, structure, ventilation, electrical and plumbing before ordering or building.

### Source

`source/make_floor_plan_20x22.py`, `source/make_engineering_drawing.py`, `source/kitchen-20x22-tail.js`, `source/kitchen-scene-20x22.js`, `source/render-app-20x22.js`, `source/viewer-20x22-app.js`, `source/viewer-20x22-template.html`, `source/build_viewer_20x22.mjs`, `work/assemble_20x22.py`, `work/render-20x22.mjs`, `work/render-plan-20x22.mjs`, `work/render-engineering-drawing.mjs`, `work/test-viewer-20x22.mjs`.

### Rebuild

```bash
npm run render     # assemble, render 9 views, export GLB
npm run plan       # annotated design floor plan
npm run drawing    # three-sheet engineering PDF + PNG sheets
npm run viewer     # self-contained HTML viewer
npm run test       # viewer smoke test
```

## Key dimensions (mm unless noted)

| Item | Value |
|---|---:|
| Overall extent | 6096 wide × 6706 deep (20′ × 22′) |
| Main strip / laundry wing | 3048 × 6706 / 3048 × 1524 |
| Ceiling | 3658 (12′-0″) |
| Worktop / base / toe-kick | 920 / 880 / 100 AFF |
| Worktop depth / base depth | 640 / 610 |
| North run | corner 610 · sink 914 · DW 610 · fridge 914 |
| Sink centre / cut-out | 1067 from E / 838 × 430 |
| Window W1 / W2 | 1219 W × 1768 H · sill 1225 · head 2993 · no sill shelf |
| Laundry door D1 / entrance D2 | 810 × 2040 / 914 × 2438 |
| Range bay / centre | 762 wide / 5029 from south |
| Peninsula | 2134 × 610 top · 920 AFF |
| Oak shelves (top) | 1700 AFF; z 3124–4588 and 5501–6096 |
| Microwave | 595 W × 400 D on south shelf |
| Washer | 760 W × 600 D, faces east |
| Laundry shelves (west wall) | 250 deep; top 1560 / 2020 AFF |
| Dining table | 1500 × 860, top 760 · against east wall |
| Banquette | 1560 long × 500 deep, seat 480, top 985 · south wall |
| North chairs | 2 upholstered chairs · face south toward banquette |

## Assumptions

1. Dapur View 2 is read as an L-shaped room: 20′ across the top, 22′ overall deep; the lower-left 10′ × 17′ is outside the room.
2. Wall thickness 140 mm, ceiling 3658 mm, window heights and 1′ splash derived from the supplied elevation; verify on site. D1 revised to 810 × 2040 mm per review.
3. D1 is a shoji-style door; D2 is an open framed entrance opening (the sketch labels it “Entrance” but shows no leaf).
4. Dining furniture, Coway-style dispenser, wall shelves and appliances are shown for design intent; confirm exact product sizes and code clearances before purchase.
5. Concept design only — not a construction, structural or MEP package.

## Still House · Japandi whole-house design

The furnished model follows the Revision C floor plan: 3.20 m clear on each side of the divider, with six 810 mm door openings. Download the [interactive 3D viewer](deliverables/House_Japandi_3D.html) and open it in a WebGL-capable browser to explore the cutaway, full-height walls, and individual room studies. Use **Lighting** to switch between **Daylight** and **Evening**. The viewer works offline.

- [Whole-house overview](deliverables/House_Japandi_Overview.jpg) and [room-by-room studies](deliverables/House_Japandi_Rooms.jpg)
- [Evening lighting preview](deliverables/House_Japandi_Evening.jpg)
- Revision C plan: [A3 PDF](deliverables/House_Plan_HD.pdf), [HD PNG](deliverables/House_Plan_HD.png), and [editable SVG](deliverables/House_Plan_HD.svg)
- [3D build instructions](source/house-3d/README.md) and [plan editing guide](House_Plan_EDITING.md)

The furnishings and lighting are a design concept, not construction or electrical drawings.
