# Poetry on Range

A website for a data poem: how 64 Montana rangelands breathe carbon (RangeSTAR model outputs, monthly 2002–2025), told in six moods of the soil.

Live site (once GitHub Pages is on): https://iram98.github.io/IramAGUproject/

## What's here

| Path | What it is |
|---|---|
| `index.html` | The first page: a collage of an engraved bunchgrass with six windows, one per soil mode, and the six mood plates below. |
| `assets/site.css`, `assets/site.js` | Styles and the small script that builds the plates and swaps photos into the windows. |
| `assets/modes.js` | The six modes: mood, rhythm, voice direction, and their numbers from the RangeSTAR analysis. Edit the text here. |
| `assets/grass.svg` | The engraved grass, drawn in code. |
| `assets/photos/` | Rangeland photos, cropped and toned for each window. A window shows its photo if `assets/photos/<mode>.jpg` exists, and a drawn sketch otherwise. |
| `ring/` | The earlier sketch, "a year, ringed", on placeholder data. |

## Changing a photo

Replace the file in `assets/photos/` with the same name (`cold-wet.jpg`, `cold-dry.jpg`, `mild-wet.jpg`, `mild-dry.jpg`, `hot-wet.jpg`, `hot-dry.jpg`). The hot, wet window also plays `hot-wet.mp4`.

## Running locally

```
python3 -m http.server 8000
```

then open http://localhost:8000/.
