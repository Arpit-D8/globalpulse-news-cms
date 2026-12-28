export const dynamic = "force-dynamic";

import type { MetadataRoute } from "next";
import { getPublishedArticles } from "@/lib/articles";
import { connectDB } from "@/lib/mongodb";
import TagModel from "@/models/Tag";
import { CATEGORIES, CATEGORY_CONFIG } from "@/lib/constants";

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
    ...CATEGORIES.map((category) => ({
      url: `${siteUrl}/category/${CATEGORY_CONFIG[category].slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];

  try {
    await connectDB();
    const [articles, tags] = await Promise.all([
      getPublishedArticles({ limit: 1000 }),
      TagModel.find({ isActive: true }).select("slug").lean(),
    ]);

    const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
      url: `${siteUrl}/articles/${encodeURIComponent(article.slug)}`,
      lastModified: article.updatedAt || article.publishedAt || undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    const tagRoutes: MetadataRoute.Sitemap = tags.map((tag) => ({
      url: `${siteUrl}/tags/${encodeURIComponent(tag.slug)}`,
      changeFrequency: "weekly",
      priority: 0.6,
    }));

    return [...staticRoutes, ...articleRoutes, ...tagRoutes];
  } catch (error) {
    console.error("Unable to generate complete sitemap:", error);
    return staticRoutes;
  }
}
