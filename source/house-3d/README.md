# Still House · Japandi interior model

This model uses the Revision C drawing. The floor polygons, wall bands, door jambs and swing directions, and window widths are read from the dimensioned SVG, in metres. Furniture is modeled in the corresponding world coordinates (x east, z south, y up).

## Build and inspect

```sh
npm run house3d
node source/house-3d/render.mjs
```

The first command bundles the viewer into one offline HTML file in `deliverables/`. The second tests its controls and captures the whole-house and room-study renders into `work/house-3d-views/`. The capture script uses Google Chrome on macOS by default; set `CHROME_PATH` to change the executable. The two presentation boards are assembled by `boards.py` using Python with Pillow.

- `day.mjs`: kitchen, dining and living.
- `bedrooms.mjs`: the three bedrooms.
- `service.mjs`: both baths and the entry utility. Bath N keeps its original layout; Bath S has the north-wall vanity, northeast corner shower, and east-wall WC.
- `shell.mjs`: the architectural model and standalone room exhibits.
- `viewer.mjs`: view presets and controls; `lighting.mjs`: daylight and warm evening lighting, with local illumination and glowing fixtures.

The modeled wall height is 2.70 m. Window heights, lighting, furniture, bathroom fittings and finishes are design assumptions, not site measurements. Bedroom NW and Bedroom W retain the supplied drawing's lack of exterior openings. This interior concept is not a construction or trade drawing.
