import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "https://binacost.vercel.app"
  ).replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login"],
        disallow: ["/api/", "/super-admin"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
