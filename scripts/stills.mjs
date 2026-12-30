// Pictures for the cards and for browsers without 3D, taken from our own scenes: node scripts/stills.mjs [name,name]
import { chromium } from "playwright-core";
import sharp from "sharp";
const only = process.argv[2]?.split(","), PICS = [
  ["sea", "pic-sea", 0, 1120, 630, [-40, 13, -132, 4, 8, -34, 40, 0, 0.02]],
  ["sea", "pic-air", 2.2, 1120, 630, [4, 114, -424, 61, 121, -352, 32, 0.02, 0.02]],
  ["port", "pic-road", 1.52, 800, 600, [20.4, 1.7, 14.6, 5.2, 2.4, 7.6, 40, 0, 0.02]],
  ["box", "pic-customs", 0, 800, 600, [2.2, 1.7, 11.2, 0.2, 1.4, 6, 33, 0, 0]],
  ["box", "pic-store", 2.1, 800, 600, [-1.4, 1.75, 10.4, 0.05, 1.35, 4, 34, 0, 0]],
  ["sea", "pic-cover", 2.9, 800, 600, [-58, 24, 150, 4, 10, 10, 38, 0, 0.02]],
  ["sea", "still-sea", 0, 1600, 900], ["box", "still-box", 0, 1600, 900], ["port", "still-port", 1, 1600, 900]];
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const s of ["sea", "box", "port"]) { const L = PICS.filter((p) => p[0] === s && (!only || only.includes(p[1]))); if (!L.length) continue; const g = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 }); await g.goto(`http://localhost:3003/lab?s=${s}&p=0&t=20`); await g.waitForFunction((n) => window.lab?.places?.[n], s, { timeout: 45000 });
  await g.addStyleTag({ content: ".head, .doors, .foot, .world { display: none !important; }" }); await g.evaluate(() => { window.nongor?.stop(); window.lab.places[Object.keys(window.lab.places)[0]].scene.traverse((o) => { if (o.material?.uniforms?.show) o.userData.route = 1; }); });
  for (const [, name, p, w, h, eye] of L) { await g.setViewportSize({ width: w, height: h }); await g.evaluate(([p, eye]) => window.labp(p, eye ?? undefined, 24), [p, eye]); await g.evaluate((on) => window.lab.places[Object.keys(window.lab.places)[0]].scene.traverse((o) => { if (o.userData.route) o.material.visible = on; }), name !== "pic-air"); await g.waitForTimeout(900); await sharp(await g.screenshot({ type: "png" })).resize(w).webp({ quality: name.startsWith("still") ? 62 : 80 }).toFile(`public/world/${name}.webp`); console.log(name); } await g.close(); }
await b.close();
