import { Track } from "@/components/pages/Track";
import { pageMeta } from "@/lib/meta";
export const generateMetadata = pageMeta("/track", "Track a box", "Type in a container number and see where the box is and what comes next.");
export default function Page() { return <Track />; }
