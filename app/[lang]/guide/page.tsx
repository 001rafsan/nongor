import { Guide } from "@/components/pages/Guide";
import { pageMeta } from "@/lib/meta";
export const generateMetadata = pageMeta("/guide", "Papers you need", "Every paper for an export or import through Chattogram, who gives it and what it is for.");
export default function Page() { return <Guide />; }
