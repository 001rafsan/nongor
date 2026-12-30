import type { MetadataRoute } from "next";
import { base } from "@/lib/base";
import { langs, local } from "@/lib/i18n";
import { services } from "@/lib/services";
import { site } from "@/lib/site";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap { return ["/", "/services", ...services.map((s) => `/services/${s.id}`), "/quote", "/track", "/size", "/guide", "/contact"].flatMap((p) => langs.map((l) => ({ url: site.url + (base ? `${local(l, p)}/`.replace("//", "/") : local(l, p)) }))); }
