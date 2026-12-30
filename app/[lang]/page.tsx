import { BoxStage } from "@/components/home/BoxStage";
import { Faq } from "@/components/home/Faq";
import { Fit } from "@/components/home/Fit";
import { Jobs } from "@/components/home/Jobs";
import { PortStage } from "@/components/home/PortStage";
import { SeaStage } from "@/components/home/SeaStage";
import { pageMeta } from "@/lib/meta";
export const generateMetadata = pageMeta("/", null);
export default function Home() { return <><SeaStage /><Jobs /><BoxStage /><Fit /><PortStage /><Faq /></>; }
