/** Ports on the map. `sea` = usual days on the water from Chattogram, `air` = days door to airport, `km` = sea distance. Typical figures, not a promise. */
export type Port = { id: string; name: string; land: string; code: string; lon: number; lat: number; sea: [number, number]; air: [number, number]; far: number; label?: boolean };
export const PORTS: Port[] = [
  { id: "sin", name: "Singapore", land: "Singapore", code: "SGSIN", lon: 103.8, lat: 1.3, sea: [5, 7], air: [1, 2], far: 1, label: true },
  { id: "sha", name: "Shanghai", land: "China", code: "CNSHA", lon: 121.5, lat: 31.2, sea: [14, 18], air: [2, 3], far: 2, label: true },
  { id: "tyo", name: "Tokyo", land: "Japan", code: "JPTYO", lon: 139.8, lat: 35.6, sea: [18, 23], air: [2, 4], far: 2.2 },
  { id: "dxb", name: "Jebel Ali", land: "UAE", code: "AEJEA", lon: 55.0, lat: 25.0, sea: [14, 19], air: [1, 3], far: 1.6, label: true },
  { id: "ham", name: "Hamburg", land: "Germany", code: "DEHAM", lon: 9.9, lat: 53.5, sea: [32, 42], air: [3, 4], far: 3, label: true },
  { id: "rtm", name: "Rotterdam", land: "Netherlands", code: "NLRTM", lon: 4.1, lat: 51.9, sea: [31, 41], air: [3, 4], far: 3 },
  { id: "fxt", name: "Felixstowe", land: "United Kingdom", code: "GBFXT", lon: 1.3, lat: 51.9, sea: [32, 42], air: [3, 4], far: 3.1 },
  { id: "bcn", name: "Barcelona", land: "Spain", code: "ESBCN", lon: 2.2, lat: 41.4, sea: [27, 36], air: [3, 4], far: 2.8 },
  { id: "nyc", name: "New York", land: "United States", code: "USNYC", lon: -74, lat: 40.7, sea: [35, 45], air: [4, 5], far: 3.7, label: true },
  { id: "lax", name: "Los Angeles", land: "United States", code: "USLAX", lon: 241.8 - 360, lat: 33.7, sea: [28, 36], air: [4, 5], far: 3.4 },
  { id: "syd", name: "Sydney", land: "Australia", code: "AUSYD", lon: 151.2, lat: -33.9, sea: [24, 31], air: [3, 5], far: 2.6 },
  { id: "cmb", name: "Colombo", land: "Sri Lanka", code: "LKCMB", lon: 79.9, lat: 6.9, sea: [5, 8], air: [1, 2], far: 1 },
];
export const port = (id: string) => PORTS.find((p) => p.id === id);
