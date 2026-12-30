/** Two made-up shipments, so the tracking page can be tried. */
export type Step = { at: string; where: string; what: string };
export type Shipment = { no: string; from: string; to: string; what: string; box: string; vessel: string; eta: string; done: number; pin: string; steps: Step[] };
export const shipments: Shipment[] = [
  { no: "NGRU4829136", from: "Chattogram", to: "Hamburg", what: "Knit garments, 1,040 cartons", box: "40 ft high cube", vessel: "Nongor Shapla", eta: "24 Jan 2027", done: 3, pin: "cmb", steps: [{ at: "18 Dec", where: "Gazipur", what: "Loaded and sealed" }, { at: "20 Dec", where: "Chattogram", what: "Cleared by customs" }, { at: "22 Dec", where: "Chattogram", what: "On board" }, { at: "27 Dec", where: "Colombo", what: "Changed to the ocean ship" }, { at: "20 Jan", where: "Hamburg", what: "Taken off the ship" }, { at: "24 Jan", where: "Hamburg", what: "Delivered" }] },
  { no: "SPNU6656275", from: "Shanghai", to: "Dhaka", what: "Machine parts, 14 crates", box: "20 ft", vessel: "Sampan Star", eta: "3 Jan 2027", done: 4, pin: "ctg", steps: [{ at: "8 Dec", where: "Shanghai", what: "On board" }, { at: "15 Dec", where: "Singapore", what: "Changed to the feeder ship" }, { at: "26 Dec", where: "Chattogram", what: "Taken off the ship" }, { at: "28 Dec", where: "Chattogram", what: "Bill of entry filed" }, { at: "30 Dec", where: "Chattogram", what: "Released, waiting for the truck" }, { at: "3 Jan", where: "Dhaka", what: "Delivered" }] },
];
export const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
/** The last figure of a container number is worked out from the ten before it (ISO 6346). */
export function check(s: string) { if (!/^[A-Z]{3}[UJZ]\d{7}$/.test(s)) return false; let n = 10; const V: Record<string, number> = {}; for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") { if (n % 11 === 0) n++; V[c] = n++; } return ([...s.slice(0, 10)].reduce((a, c, i) => a + (V[c] ?? +c) * 2 ** i, 0) % 11) % 10 === +s[10]; }
