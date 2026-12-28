import type { MetadataRoute } from "next";
import { getPublishedArticles } from "@/lib/articles";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://globalpulse-news-cms.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${siteUrl}/search`,
      changeFrequency: "weekly",
      priority: 0.5,
    },
  ];

  try {
    const articles = await getPublishedArticles({ limit: 1000 });
    const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
      url: `${siteUrl}/articles/${encodeURIComponent(article.slug)}`,
      lastModified: article.updatedAt || article.publishedAt || undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticRoutes, ...articleRoutes];
  } catch (error) {
    console.error("Unable to generate article sitemap:", error);
    return staticRoutes;
  }
}
