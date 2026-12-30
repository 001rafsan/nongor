"use client";
import { ArrowUpRight, Plus } from "lucide-react";
import { Link } from "@/components/ui/Link";
import { useLang } from "@/components/ui/Lang";
const Q: [string, string][] = [["What do I need before I can export?", "A trade licence, a TIN, a BIN and an Export Registration Certificate (ERC). For every shipment your bank also certifies an EXP form. The guide lists them all."], ["Can I send just a few cartons?", "Yes. From 1 m³ your cartons share a box with other cargo. Under about 200 kg, compare it with air: the difference is often small."], ["What is the difference between FOB and CIF?", "With FOB the seller pays until the goods are on the ship, and the buyer pays the sea freight. With CIF the seller also pays the freight and the insurance to the other port."], ["Who pays the duty?", "The one who imports. We work it out from the HS code before the ship arrives, so the amount is no surprise."], ["What if my cargo is damaged?", "Take photos before you unload and write it on the delivery paper. Call us the same day. With cargo insurance we claim the invoice value plus 10%."]];
export function Faq() {
  const { t } = useLang();
  return <section className="paper sec"><div className="wrap faq"><div><h2 className="t-lg">{t("Asked every week")}</h2><p style={{ marginTop: 16 }}><Link href="/guide" className="more">{t("All papers, step by step")}<ArrowUpRight /></Link></p></div><div>{Q.map(([q, a]) => <details key={q}><summary>{t(q)}<Plus /></summary><p>{t(a)}</p></details>)}</div></div></section>;
}
