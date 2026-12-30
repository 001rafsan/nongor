import { Size } from "@/components/pages/Size";
import { pageMeta } from "@/lib/meta";
export const generateMetadata = pageMeta("/size", "Will it fit?", "Type in the size of a carton and how many you have, and see them loaded into a container.");
export default function Page() { return <Size />; }
