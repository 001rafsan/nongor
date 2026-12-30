import { Contact } from "@/components/pages/Contact";
import { pageMeta } from "@/lib/meta";
export const generateMetadata = pageMeta("/contact", "Contact", "Write or call us about your shipment, in Bangla or English.");
export default function Page() { return <Contact />; }
