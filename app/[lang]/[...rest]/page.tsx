import { notFound } from "next/navigation";
import Lost from "../not-found";
/** The static build needs one real page to use as its 404 (scripts/pages.mjs). */
export const generateStaticParams = () => [{ rest: ["lost"] }];
/** Any address that is not a page. */
export default async function Page({ params }: { params: Promise<{ rest: string[] }> }) { if ((await params).rest.join("/") === "lost") return <Lost />; notFound(); }
