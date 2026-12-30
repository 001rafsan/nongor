import { Quote } from "@/components/pages/Quote";
import { pageMeta } from "@/lib/meta";
export const generateMetadata = pageMeta("/quote", "Get a price", "Choose a port, type in your cartons and see a sample price and the usual time by sea and by air.");
export default function Page() { return <Quote />; }
