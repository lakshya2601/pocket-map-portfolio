# Pocket map portfolio

Lakshya Porwal's portfolio: a folded paper map of India that opens into the places he works, drinks coffee and travels. Each place pops up as a small paper diorama.

Inspired by the pop-up book idea on muhraufan.com, built from scratch with our own places, art and code.

## Stack

- Next.js (App Router) + TypeScript
- React Three Fiber (Three.js) for the folding map and pop-up scenes
- GSAP for motion
- Fonts bundled from Fontsource: Plus Jakarta Sans, Caveat

## Structure

```text
src/
  app/            page, layout, global tokens (Kraft and coffee palette)
  data/
    india-outline.ts   Survey of India boundary, simplified (DataMeet)
    places.ts          3 regions, 9 stops, privacy level per stop
  lib/
    geo.ts        projection: [lon, lat] -> flat map coordinates
```

## Build phases

1. Setup, tokens, data, official outline (done)
2. Map hero: fold, unfold, region pins
3. Scene engine + home desk scene
4. Home region: café, Dhar, Mandu
5. Himalayas + Bengaluru scenes, motorcycle trail
6. Lighting by Indian time, ambient life
7. Bio, projects shelf, stack on the laptop
8. Polish and launch

## Map data

The outline comes from [DataMeet's maps](https://github.com/datameet/maps) (`Country/india-soi.geojson`, Survey of India boundary), simplified with mapshaper. Private places (home, family home) are pinned at city or town level only.

## Run

```bash
npm install
npm run dev
```
