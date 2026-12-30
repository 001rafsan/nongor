"use client";
import { ArrowUpRight } from "lucide-react";
import { useLang } from "@/components/ui/Lang";
import { Link } from "@/components/ui/Link";
import { Stage } from "@/components/ui/Stage";
export default function Lost() { const { t } = useLang(); return <Stage name="sea" vh={100} line={[[0, 2.9], [1, 2.9]]} eye={{ wide: [[0, -58, 24, 150, 4, 10, 10, 40, 0.16, 0.04], [1, -58, 24, 150, 4, 10, 10, 40, 0.16, 0.04]], tall: [[0, -70, 34, 196, 2, 12, 10, 46, 0, 0.14], [1, -70, 34, 196, 2, 12, 10, 46, 0, 0.14]] }} label={t("A container ship at sea")}><div className="part svc-shade" /><div className="part svc"><h1 className="t-xl">{t("That page has sailed.")}</h1><p className="lead" style={{ marginBottom: 24 }}>{t("The address is wrong, or the page has moved.")}</p><Link href="/" className="btn btn-hot btn-big">{t("Back to the start")}<ArrowUpRight /></Link></div></Stage>; }
