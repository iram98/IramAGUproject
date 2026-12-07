# Poetry on Range

A website for a data poem: how 64 Montana rangelands breathe carbon (RangeSTAR model outputs, monthly 2002–2025), told in six moods of the soil.

Live site (once GitHub Pages is on): https://iram98.github.io/IramAGUproject/

## What's here

| Path | What it is |
|---|---|
| `index.html` | The landing page: sliders for air temperature and soil moisture pick one of six soil modes; a pencil print of a ranch with six photo windows lights up the chosen one; the six mood plates sit below. |
| `assets/site.css`, `assets/site.js` | Styles and the small script that builds the plates and swaps photos into the windows. |
| `assets/modes.js` | The six modes: mood, rhythm, voice direction, and their numbers from the RangeSTAR analysis. Edit the text here. |
| `assets/print.jpg` | The pencil print, made from a ranch photograph. |
| `assets/voices.js` | Draft poem lines for each mode. Replace them with your own. |
| `assets/photos/` | Rangeland photos, cropped and toned for each window. Each window shows `assets/photos/<mode>.jpg`. |
| `ring/` | The earlier sketch, "a year, ringed", on placeholder data. |

## Changing a photo

Replace the file in `assets/photos/` with the same name (`cold-wet.jpg`, `cold-dry.jpg`, `mild-wet.jpg`, `mild-dry.jpg`, `hot-wet.jpg`, `hot-dry.jpg`). Three windows play short loops: `mild-wet.mp4`, `mild-dry.mp4` and `hot-wet.mp4`.

## Running locally

```
python3 -m http.server 8000
```

then open http://localhost:8000/.
