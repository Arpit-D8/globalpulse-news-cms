import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa6";
import { ArticleCard, getArticleImage } from "@/components/site/ArticleCard";
import { BreakingTicker } from "@/components/site/BreakingTicker";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import {
  getArticleBySlug,
  getPublishedArticles,
} from "@/lib/articles";
import { CATEGORY_CONFIG } from "@/lib/constants";
import { formatSiteDateFull } from "@/lib/utils/date";
import { notFound } from "next/navigation";

export const runtime = "nodejs";

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

/**
 * Keep article markup intentionally limited to formatting elements.
 * All attributes are removed except a small, validated set on links/images.
 * This prevents stored article content from injecting scripts or event handlers.
 */
function sanitizeArticleHtml(input: string): string {
  const withoutDangerousBlocks = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|form|svg|math|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form|svg|math|template)\b[^>]*\/?\s*>/gi, "");

  const allowedTags = new Set([
    "p", "br", "h1", "h2", "h3", "h4", "blockquote", "ul", "ol", "li",
    "strong", "b", "em", "i", "u", "s", "del", "a", "img", "hr",
    "pre", "code", "figure", "figcaption",
  ]);

  return withoutDangerousBlocks.replace(
    /<\/?([a-z][a-z0-9-]*)\b([^>]*)>/gi,
    (match, rawTag: string, rawAttributes: string) => {
      const tag = rawTag.toLowerCase();
      if (!allowedTags.has(tag)) return "";
      const closing = /^<\//.test(match);
      if (closing) return ["br", "hr", "img"].includes(tag) ? "" : `</${tag}>`;
      if (["br", "hr"].includes(tag)) return `<${tag}>`;

      if (tag === "a") {
        const href = rawAttributes.match(/\bhref\s*=\s*["']([^"']*)["']/i)?.[1] ?? "";
        const safeHref = /^(https?:|mailto:|\/)/i.test(href) ? href.replace(/["<>]/g, "") : "";
        return safeHref ? `<a href="${safeHref}" rel="nofollow noopener noreferrer">` : "<a>";
      }

      if (tag === "img") {
        const src = rawAttributes.match(/\bsrc\s*=\s*["']([^"']*)["']/i)?.[1] ?? "";
        const alt = rawAttributes.match(/\balt\s*=\s*["']([^"']*)["']/i)?.[1] ?? "";
        if (!/^(https?:|\/)/i.test(src)) return "";
        return `<img src="${src.replace(/["<>]/g, "")}" alt="${alt.replace(/["<>]/g, "")}">`;
      }

      return `<${tag}>`;
    },
  );
}

function ArticleBody({ content }: { content: string }) {
  const looksLikeHtml = /<\/?[a-z][^>]*>/i.test(content);
  const html = looksLikeHtml
    ? sanitizeArticleHtml(content)
    : content
        .split(/\n{2,}/)
        .map((paragraph) => `<p>${paragraph.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`)
        .join("");

  return <div className="prose-news text-lg" dangerouslySetInnerHTML={{ __html: html }} />;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata | Response> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    return new Response(null, { status: 404 });
  }

  return {
    title: article.title,
    description: article.summary,
    openGraph: {
      title: article.title,
      description: article.summary,
      type: "article",
      publishedTime: article.publishedAt,
      authors: [article.author],
      images: [getArticleImage(article)],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.summary,
      images: [getArticleImage(article)],
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const related = await getPublishedArticles({
    category: article.category,
    excludeSlug: article.slug,
    limit: 3,
  });
  const breaking = await getPublishedArticles({ limit: 8 });

  return (
    <main>
      <Header />
      <BreakingTicker articles={breaking.filter((item) => item.isBreaking)} />

      <article className="bg-white">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <Link
            href={`/category/${CATEGORY_CONFIG[article.category].slug}`}
            className="inline-flex items-center gap-2 text-sm font-black uppercase text-red-700 hover:underline"
          >
            <FaArrowLeft aria-hidden="true" />
            {article.category}
          </Link>

          <div className="mt-6 border-t-4 border-neutral-950 pt-6">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-red-700">
              {article.isBreaking ? "Breaking News" : CATEGORY_CONFIG[article.category].kicker}
            </p>
            <h1 className="mt-3 break-words text-3xl font-black leading-tight tracking-normal text-neutral-950 sm:text-4xl md:text-6xl">
              {article.title}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-neutral-600 sm:mt-5 sm:text-lg sm:leading-8 md:text-xl">
              {article.summary}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-neutral-200 py-4 text-sm font-semibold text-neutral-600">
              <span>By {article.author}</span>
              {article.sourceUrl && /^https?:\\/\\//i.test(article.sourceUrl) && (
                <a
                  href={article.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-700 hover:underline"
                >
                  Source: {article.sourceName || "Original publisher"}
                </a>
              )}
              <time dateTime={article.publishedAt}>
                {formatSiteDateFull(article.publishedAt)}
              </time>
            </div>

            {article.tags && article.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-[0.18em] text-neutral-500">Tags:</span>
                {article.tags.map((tag) => (
                  <Link
                    key={tag._id}
                    href={`/tags/${tag.slug}`}
                    className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-700 transition hover:bg-red-700 hover:text-white"
                  >
                    {tag.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4">
          <div className="relative aspect-[4/3] max-h-[620px] min-h-0 w-full overflow-hidden bg-neutral-200 sm:aspect-[16/8] sm:min-h-72">
            <Image
              src={getArticleImage(article)}
              alt={article.title}
              fill
              priority
              sizes="100vw"
              className="max-h-[620px] w-full object-cover"
            />
          </div>
        </div>

        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:gap-10 sm:py-10 lg:grid-cols-[1fr_280px]">
          <ArticleBody content={article.content} />

          <aside className="border-t-4 border-red-700 pt-4">
            <p className="text-sm font-black uppercase tracking-[0.18em] text-neutral-950">
              Related
            </p>
            <div className="mt-3 divide-y divide-neutral-200">
              {related.length > 0 ? (
                related.map((item) => (
                  <ArticleCard key={item._id} article={item} variant="compact" />
                ))
              ) : (
                <p className="py-4 text-sm leading-6 text-neutral-600">
                  More {article.category} stories will appear here.
                </p>
              )}
            </div>
          </aside>
        </div>
      </article>

      <Footer />
    </main>
  );
}
