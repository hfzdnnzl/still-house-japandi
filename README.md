# Still House · Japandi interiors

**[Explore the 3D house on GitHub Pages](https://hfzdnnzl.github.io/still-house-japandi/)**

Still House is a furnished, whole-house model based on the Revision C floor plan: a **6.85 × 14.95 m** exterior, two **3.20 m clear** sides, and six **810 mm** door openings. Explore the whole-house cutaway, switch to full-height walls, or isolate a room. The **Daylight** and **Evening** presets show how the oak, linen, plaster, and stone read under different lighting.

[![Still House whole-house cutaway and Japandi material palette](deliverables/House_Japandi_Overview.jpg)](https://hfzdnnzl.github.io/still-house-japandi/)

## Downloads

- [Interactive 3D viewer](deliverables/House_Japandi_3D.html) — download and open in a WebGL-capable browser for offline use.
- [Room-by-room renders](deliverables/House_Japandi_Rooms.jpg), [Bath S close-up](deliverables/House_Japandi_Bath_S.jpg), and [evening lighting preview](deliverables/House_Japandi_Evening.jpg).
- Revision C floor plan: [A3 PDF](deliverables/House_Plan_HD.pdf), [HD PNG](deliverables/House_Plan_HD.png), and [editable SVG](deliverables/House_Plan_HD.svg).

## Build and edit

```sh
npm ci
npm run build      # rebuild the standalone viewer and assemble the Pages site
npm run test       # verify the viewer in Chrome and render preview images
npm run houseplan  # regenerate the SVG, PNG, and PDF floor plan
```

See [3D build notes](source/house-3d/README.md) and the [floor-plan editing guide](House_Plan_EDITING.md). The Pages workflow publishes the assembled house viewer and its linked downloads when `main` changes.

The design is a concept, not a construction or electrical drawing. Verify site dimensions, fittings, and trade requirements before installation.
