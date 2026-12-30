# Nongor

Export and import website, English at `/` and Bangla at `/bn`. Next.js 15, three.js. The ship, plane, truck, crane and container are our own models.

    npm run dev -- -p 3003      # http://localhost:3003

Everything about the company is a sample: name, phone, e-mail, prices, shipments. Change these before it goes live:

| What | Where |
| --- | --- |
| Name, phone, e-mail, address | `lib/site.ts` |
| Ports, days at sea and in the air | `lib/ports.ts` |
| Prices | `sample()` in `lib/fit.ts` |
| Shipments on the tracking page | `lib/track.ts` |
| Services: words and camera | `lib/services.ts` |
| Papers in the guide | `lib/papers.ts` |
| Bangla | `lib/bn.ts` (`node scripts/words.mjs` lists what is missing) |

The forms do not send anything yet. They write the request out so it can be copied or opened in an e-mail program.

## Going live (GitHub Pages)

https://001rafsan.github.io/nongor/ (Bangla: https://001rafsan.github.io/nongor/bn/). `main` holds the source, `gh-pages` the finished files. A push to `main` alone does not change the live site. To publish again, stop the dev server, then:

    node scripts/pages.mjs       # writes the site into out/
    node scripts/serve.mjs       # optional: look at it on http://localhost:3014/nongor/
    bash scripts/publish.sh

## 3D

- One canvas behind the page (`lib/three/engine.ts`). It shows one of three places from `lib/three/sets`: `sea`, `box`, `port`. A `<Stage>` or `<Side>` (`components/ui/Stage.tsx`) is a window onto a place.
- Models are built by the Python scripts in `art/` with Blender: `TH=3 bash art/pack.sh ship` writes `public/world/ship.mesh`. Textures: `art/tex.py`.
- Card pictures and the pictures for browsers without 3D: `node scripts/stills.mjs` (needs the dev server).

## Checks

    npm run typecheck
    DIST=.next-check npx next build      # a test build that leaves the live preview alone
    node scripts/check.mjs               # layout of every page, both languages, five sizes
    node scripts/use.mjs                 # forms, links, keyboard
    node scripts/speed.mjs http://localhost:3003

Photos: Poly Haven (CC0). Map: Natural Earth (public domain).
