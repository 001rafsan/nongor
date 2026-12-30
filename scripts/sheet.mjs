// Many pictures on one: node scripts/sheet.mjs OUT.jpg COLS WIDTH a.jpg b.jpg …
import sharp from "sharp";
const [, , out, cols, w, ...f] = process.argv, W = +w, C = +cols;
const im = await Promise.all(f.map((x) => sharp(x).resize({ width: W }).toBuffer({ resolveWithObject: true }))), rows = []; for (let i = 0; i < im.length; i += C) rows.push(im.slice(i, i + C)); let y = 0; const put = [];
for (const r of rows) { r.forEach((q, i) => put.push({ input: q.data, left: i * (W + 6), top: y })); y += Math.max(...r.map((q) => q.info.height)) + 6; }
await sharp({ create: { width: C * (W + 6) - 6, height: y - 6, channels: 3, background: "#f0f" } }).composite(put).jpeg({ quality: 86 }).toFile(out);
