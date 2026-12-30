// Pictures of a 3D place at chosen moments: node scripts/lab.mjs OUTDIR sea 0,1,2 [1440x810]
import { chromium } from "playwright-core";
const [, , out, s, ps, size = "1440x810"] = process.argv, [w, h] = size.split("x").map(Number);
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }), g = await b.newPage({ viewport: { width: w, height: h } }); const log = new Set();
g.on("console", (m) => { if (["error", "warning"].includes(m.type())) log.add(m.text().slice(0, 1800)); }); g.on("pageerror", (e) => log.add("PAGE " + e.message));
await g.goto(`http://localhost:3003/lab?s=${s}&p=0&t=20`, { waitUntil: "domcontentloaded" }); const t0 = Date.now(); let ok = true;
await g.waitForFunction((n) => window.lab?.places?.[n], s, { timeout: 45000 }).catch(() => { ok = false; }); console.log("loaded", ok, Date.now() - t0, "ms");
if (ok) { for (const p of ps.split(",")) { await g.evaluate((q) => window.labp(+q), p); await g.waitForTimeout(500); await g.screenshot({ path: `${out}/${s}_${p}_${w}.jpg`, quality: 88, type: "jpeg" }); }
  console.log(await g.evaluate(async () => { const e = window.lab; e.hold = null; await new Promise((r) => setTimeout(r, 3500)); return JSON.stringify({ ms: e.stats.ms, ratio: e.ratio, tris: e.r.info.render.triangles, calls: e.r.info.render.calls, gpu: (() => { const g = e.r.getContext(), x = g.getExtension("WEBGL_debug_renderer_info"); return g.getParameter(x.UNMASKED_RENDERER_WEBGL); })() }); })); }
[...log].slice(0, 6).forEach((l) => console.log("LOG", l)); await b.close();
