"use client";
import { Fit } from "@/components/home/Fit";
import { useLang } from "@/components/ui/Lang";
import { KINDS } from "@/lib/fit";
export function Size() {
  const { t, n } = useLang();
  return <><Fit page /><section className="paper sec"><div className="wrap"><h2 className="t-md">{t("The three usual boxes, inside")}</h2><div style={{ overflowX: "auto", marginTop: 24 }}><table className="num kinds"><thead><tr>{["Box", "Length", "Width", "Height", "Room", "Most cargo"].map((h) => <th key={h} scope="col">{t(h)}</th>)}</tr></thead><tbody>{KINDS.map((k) => <tr key={k.id}><th scope="row">{t(k.name)}</th><td>{n(k.l / 100, 2)} {t("m")}</td><td>{n(k.w / 100, 2)} {t("m")}</td><td>{n(k.h / 100, 2)} {t("m")}</td><td>{n(k.m3, 1)} {t("m³")}</td><td>{n(k.kg / 1000, 1)} {t("t")}</td></tr>)}</tbody></table></div><p className="hint" style={{ marginTop: 18 }}>{t("Boxes differ a little from one owner to the next. The road limit in Bangladesh is often lower than what the box itself can carry.")}</p></div></section></>;
}
