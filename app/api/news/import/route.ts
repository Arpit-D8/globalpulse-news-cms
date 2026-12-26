import { connectDB } from "@/lib/mongodb";
import Article from "@/models/Article";
import Category from "@/models/Category";
import { generateUniqueSlug } from "@/lib/services/article.service";
import { NewsAPIProvider, NewsManager } from "@/services/ai/news";
import { successResponse, handleService } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rate-limit";
import { timingSafeEqual } from "node:crypto";

function isAuthorizedCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || !authorization?.startsWith("Bearer ")) return false;
  const provided = Buffer.from(authorization.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function GET(request: Request) {
  return POST(request);
}

/**
 * Import reference records only. Publisher descriptions, article bodies and
 * publisher images are deliberately not copied or re-hosted. Editors must
 * write an original report and use properly licensed/owned media before
 * publishing.
 */
export async function POST(request: Request) {
  const rateLimitResult = await checkRateLimit(request, "news:import");
  if (rateLimitResult) return rateLimitResult;

  return handleService(async () => {
    if (!isAuthorizedCronRequest(request)) await requireAdmin();
    await connectDB();

    // The admin UI sends the exact batch it displayed during Fetch.
    // Scheduled/legacy callers without a body retain the live-fetch behavior.
    let articles;
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const payload = await request.json().catch(() => null);
      if (!payload || !Array.isArray(payload.articles)) {
        throw new Error("Invalid import payload. Fetch news again and retry.");
      }
      if (payload.articles.length > 100) {
        throw new Error("Import batch is too large. Maximum is 100 articles.");
      }
      articles = payload.articles;
    } else {
      const manager = new NewsManager([new NewsAPIProvider()]);
      articles = await manager.fetchAllNews();
    }

    let imported = 0;
    let skipped = 0;
    let failed = 0;

    for (const rawItem of articles) {
      try {
        // Accept only the fields needed to create a reference record.
        const item = {
          title: typeof rawItem?.title === "string" ? rawItem.title : "",
          url: typeof rawItem?.url === "string" ? rawItem.url : "",
          source: typeof rawItem?.source === "string" ? rawItem.source : "Original publisher",
          author: typeof rawItem?.author === "string" ? rawItem.author : undefined,
          category: typeof rawItem?.category === "string" ? rawItem.category : "India",
          publishedAt: rawItem?.publishedAt ? new Date(rawItem.publishedAt) : new Date(),
        };
        let sourceUrl: URL;
        try {
          sourceUrl = new URL(item.url);
        } catch {
          failed++;
          continue;
        }
        if (sourceUrl.protocol !== "https:") {
          failed++;
          continue;
        }

        const title = String(item.title || "").trim().slice(0, 500);
        if (!title || title.toLowerCase() === "[removed]") {
          skipped++;
          continue;
        }

        const baseSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const normalizedSourceUrl = sourceUrl.toString();
        const existing = await Article.findOne({
          $or: [
            { sourceUrl: normalizedSourceUrl },
            { canonicalUrl: normalizedSourceUrl },
            { slug: baseSlug },
            { title },
          ],
        })
          .collation({ locale: "en", strength: 2 })
          .select("_id")
          .lean();

        if (existing) {
          skipped++;
          continue;
        }

        const slug = await generateUniqueSlug(baseSlug);
        const categoryName = (item.category as string) || "India";
        let category = await Category.findOne({
          name: { $regex: new RegExp(`^${categoryName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
        }).select("_id").lean();

        if (!category) {
          category = await Category.create({
            name: categoryName,
            slug: categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            description: `News about ${categoryName}`,
            displayOrder: 999,
            isActive: true,
          });
        }

        await Article.create({
          title,
          slug,
          summary: "Reference imported. Write an original summary before publishing.",
          content: "EDITOR CHECKLIST\n\n1. Read the linked original source.\n2. Independently verify the facts with reliable sources.\n3. Write an original article in your own words; do not copy the publisher's description or article text.\n4. Add only images that Vidarbha Print owns, has licensed, or is otherwise authorized to use.\n5. Keep the source attribution and original-source link.\n6. Publish only after editorial and rights review.",
          category: category._id,
          status: "draft",
          publishedAt: Number.isNaN(item.publishedAt.getTime()) ? new Date() : item.publishedAt,
          // Keep the publisher link as attribution, not as this site's SEO canonical.
          sourceUrl: normalizedSourceUrl,
          sourceName: String(item.source || "Original publisher").trim().slice(0, 200),
          sourceAuthor: item.author ? String(item.author).trim().slice(0, 200) : undefined,
        });

        imported++;
      } catch (error) {
        console.error(`[news-import] Failed to import reference "${String(rawItem?.title || "untitled")}":`, error);
        failed++;
      }
    }

    return successResponse({ imported, skipped, failed, total: articles.length });
  });
}
