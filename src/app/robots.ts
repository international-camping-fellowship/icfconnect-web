import type { MetadataRoute } from "next";
import { isProductionSite } from "@/site";

export default function robots(): MetadataRoute.Robots {
  return isProductionSite
    ? { rules: { userAgent: "*", allow: "/" } }
    : { rules: { userAgent: "*", disallow: "/" } };
}
