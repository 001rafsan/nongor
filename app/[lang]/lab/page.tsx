import { notFound } from "next/navigation";
import { Lab } from "@/components/site/Lab";
/** Only while developing: scripts/lab.mjs and scripts/stills.mjs take their pictures here. */
export default function Page() { if (process.env.NODE_ENV === "production") notFound(); return <Lab />; }
