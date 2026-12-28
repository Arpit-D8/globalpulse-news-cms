import { NewsItem, NewsProvider } from "./types";

type NewsApiArticle = {
  title?: string | null;
  url: string;
  urlToImage?: string | null;
  source?: { name?: string | null };
  author?: string | null;
  keywords?: string[];
  publishedAt?: string;
};

type NewsApiResponse = {
  articles: NewsApiArticle[];
};

export class NewsAPIProvider implements NewsProvider {
  name = "NewsAPI";

  async fetchNews(): Promise<NewsItem[]> {
    const apiKey = process.env.NEWS_API_KEY;

    if (!apiKey) {
      throw new Error("Missing NEWS_API_KEY");
    }

    const url =
  `https://newsapi.org/v2/everything?q=India&language=en&pageSize=20&sortBy=publishedAt&apiKey=${apiKey}`;
    const response = await fetch(url, {
      next: {
        revalidate: 1800,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch news from NewsAPI");
    }

    const data = (await response.json()) as NewsApiResponse;
    console.log("Status:", response.status);


    return data.articles.map((article, index): NewsItem => ({
      id: `${Date.now()}-${index}`,

      title: article.title ?? "",

      // Store only reference metadata; do not ingest publisher text.
      description: "",

      url: article.url,

      // Publisher images are displayed as editorial references only. They
      // are not attached to imported articles or republished automatically.
      image:
        typeof article.urlToImage === "string" &&
        article.urlToImage.startsWith("https://")
          ? article.urlToImage
          : undefined,

      source: article.source?.name ?? "NewsAPI",

      author: article.author ?? "",

      keywords: Array.isArray(article.keywords) ? article.keywords : undefined,

      category: "India",

      publishedAt: article.publishedAt
        ? new Date(article.publishedAt)
        : new Date(),
    }));
  }
}