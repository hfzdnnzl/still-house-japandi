# Editing the house plan yourself

Two ways: edit the drawing directly as vectors, or change the Python generator and re-render.

## Option A — direct visual editing (fastest for small changes)

Open the **SVG** in a vector editor:

- **Figma** — File → Import file → `deliverables/House_Plan_HD.svg`
- **Adobe Illustrator** — File → Open the SVG
- **Inkscape (free)** — File → Open the SVG

The SVG is true vector artwork, not an image. Text remains editable text. The plan geometry is grouped under `id="plan"`: double-click or ungroup it to reach individual walls, room fills, doors, windows and dimension lines.

Fonts used: **Baskerville** for the main title and **Avenir Next** for the rest. Both are standard on macOS; on another machine, install those fonts or accept a substitute.

Save your edited SVG under a **new name**, then export:

- PNG: 3000 × 4243 px (or 2.5× the 1200 × 1697 artboard)
- PDF: A3 portrait, 297 × 420 mm

Things that are text: room names, areas, dimension numbers, notes and schedules. Move/copy them separately from the `plan` group. If you change a dimension number, also move the wall/room geometry to match.

## Option B — generator editing (reproduces the whole sheet)

Open [`source/make_house_plan.py`](source/make_house_plan.py) in any text editor. Search for these sections or names:

| What | Where |
|---|---|
| Overall dimensions and room boundaries | `Plan geometry (metres)` at the top |
| Door locations, hinge sides and width | `DOOR_WIDTH` and the `Door(...)` definitions |
| Room colours and floor shapes | `Main floor colours` and `PLAN: floors` |
| Window positions | `win_h(...)` calls in `PLAN: windows` |
| Room labels and schedule | `ROOM LABELS` and `RIGHT RAIL` |

For `Door(name, hinge, along, opens)`, the `hinge` is a point in metres from the top-left corner. Positive x goes right and positive y goes down. `along` gives the direction from the hinge to the opposite jamb, and `opens` gives the direction of the open leaf. For example, Bedroom SE uses `(1, 0)` and `(0, 1)` so it hinges on the left jamb and opens down into the room.

To move a door along its existing wall, edit its hinge location. The wall gap, white threshold, open leaf and swing arc follow automatically and use `DOOR_WIDTH` (currently 0.81 m for all doors). For a room size change, edit the geometry rather than the displayed text: the dimension chains and room areas are calculated from the drawing. Label positions still need a visual check after any layout change.

After editing, from the project folder run:

```bash
npm run houseplan
```

This regenerates and overwrites:

- `deliverables/House_Plan_HD.svg`
- `deliverables/House_Plan_HD.png`
- `deliverables/House_Plan_HD.pdf`

If Node dependencies are missing: `npm install` first. The render script expects Google Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; set the `CHROME_PATH` environment variable to use another executable path.

## Safer workflow

Copy the file before editing, e.g. `House_Plan_HD_v2.svg`, so the approved version stays intact. For a quick change to a name, area or dimension label, Option A is easiest. For moving walls or doors consistently, Option B keeps the geometry, dimensions and notes together.
