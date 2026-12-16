import { getArticleById, updateArticle, deleteArticle } from "@/lib/services/article.service";
import { handleService, successResponse } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rate-limit";
import { validate } from "@/lib/validation/shared";
import { articleUpdateSchema } from "@/lib/validation/article";
import { ValidationError } from "@/lib/errors";

// ---------------------------------------------------------------------------
// GET /api/admin/articles/[id]
// ---------------------------------------------------------------------------

/**
 * Fetch a single article by ID.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handleService(async () => {
    await requireAdmin();
    const { id } = await params;
    const article = await getArticleById(id);
    return successResponse(article);
  });
}

// ---------------------------------------------------------------------------
// PUT /api/admin/articles/[id]
// ---------------------------------------------------------------------------

/**
 * Update an existing article by ID.
 *
 * Field transformation: ArticleForm sends authorId / categoryId /
 * featuredImageId / tags / seoTitle / seoDescription / canonicalUrl.  These
 * are mapped to Mongoose field names (author / category / featuredImage)
 * after Zod validation so the service layer receives the correct shape.
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Rate limit: 30 requests/minute/IP
  const rateLimitResult = await checkRateLimit(request, "admin:write");
  if (rateLimitResult) {
    return rateLimitResult;
  }

  return handleService(async () => {
    await requireAdmin();
    const { id } = await params;
    const body = await request.json();
    const data = validate(articleUpdateSchema, body);

    // Transform ArticleForm field names → Mongoose field names.
    const transformed: Record<string, unknown> = {};
    if (data.title !== undefined) transformed.title = data.title;
    // Preserve the current slug when the form submits it unchanged. The
    // uniqueness generator must not treat the article's own slug as a conflict.
    if (data.slug !== undefined) {
      const currentArticle = await getArticleById(id);
      if (data.slug !== currentArticle.slug) transformed.slug = data.slug;
    }
    if (data.summary !== undefined) transformed.summary = data.summary;
    if (data.content !== undefined) transformed.content = data.content;
    if (data.authorId !== undefined) transformed.author = data.authorId;
    if (data.categoryId !== undefined) transformed.category = data.categoryId;
    // Empty image IDs are not valid MongoDB ObjectIds. Use null to explicitly
    // clear the optional reference instead of passing an empty string.
    if (data.featuredImageId !== undefined) {
      transformed.featuredImage = data.featuredImageId || null;
    }
    if (data.tags !== undefined) transformed.tags = data.tags;
    if (data.status !== undefined) transformed.status = data.status;
    if (data.isBreaking !== undefined) transformed.isBreaking = data.isBreaking;
    if (data.isFeatured !== undefined) transformed.isFeatured = data.isFeatured;
    if (data.seoTitle !== undefined) transformed.seoTitle = data.seoTitle;
    if (data.seoDescription !== undefined) transformed.seoDescription = data.seoDescription;
    if (data.canonicalUrl !== undefined) transformed.canonicalUrl = data.canonicalUrl;
    if (data.publishedAt !== undefined) transformed.publishedAt = new Date(data.publishedAt);

    const article = await updateArticle(id, transformed);
    return successResponse(article);
  });
}

// ---------------------------------------------------------------------------
// PATCH /api/admin/articles/[id]
// ---------------------------------------------------------------------------

/**
 * Partial update — currently used for status transitions (draft → published,
 * published → archived, archived → draft).
 *
 * Validates required fields before allowing "published" status.
 * Auto-sets publishedAt when transitioning to published.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Rate limit: 60 requests/minute/IP
  const rateLimitResult = await checkRateLimit(request, "admin:write");
  if (rateLimitResult) {
    return rateLimitResult;
  }

  return handleService(async () => {
    await requireAdmin();
    const { id } = await params;
    const body = await request.json();
    const { status, publishedAt, ...rest } = body;

    const update: Record<string, unknown> = { ...rest };

    // Apply status change.
    if (status) {
      const validStatuses = ["draft", "published", "archived"];
      if (!validStatuses.includes(status)) {
        throw new ValidationError(`Invalid status: ${status}`);
      }
      update.status = status;

      // Validate required fields before allowing "published" status.
      if (status === "published") {
        const current = await getArticleById(id);

        const missingFields: string[] = [];
        if (!current.title?.trim()) missingFields.push("title");
        if (!current.content?.trim() || current.content.trim().length < 10) missingFields.push("content");
        if (!current.category?.trim()) missingFields.push("category");
        if (!current.author?.trim()) missingFields.push("author");

        if (missingFields.length > 0) {
          throw new ValidationError(`Cannot publish: missing required fields — ${missingFields.join(", ")}`);
        }

        // Imported reference records must be converted into original, edited
        // reporting before they can be published. This server-side guard also
        // covers the quick-publish action in the article list.
        if (current.sourceUrl) {
          const editorialIssues: string[] = [];
          if (!current.featuredImage) editorialIssues.push("a licensed or owned featured image");
          if (
            !current.summary?.trim() ||
            current.summary.toLowerCase().includes("reference imported")
          ) {
            editorialIssues.push("an original summary");
          }
          if (
            !current.content?.trim() ||
            current.content.includes("EDITOR CHECKLIST") ||
            current.content.trim().length < 200
          ) {
            editorialIssues.push("original article content (at least 200 characters)");
          }

          if (editorialIssues.length > 0) {
            throw new ValidationError(
              `Imported reference draft is not ready to publish. Add ${editorialIssues.join(", ")} after editorial verification.`
            );
          }
        }
      }

      // Auto-set publishedAt when transitioning to published.
      if (status === "published" && !publishedAt) {
        update.publishedAt = new Date();
      } else if (publishedAt) {
        update.publishedAt = new Date(publishedAt);
      }
    } else if (publishedAt !== undefined) {
      // Standalone publishedAt update.
      update.publishedAt = new Date(publishedAt);
    }

    if (Object.keys(update).length === 0) {
      throw new ValidationError("No fields to update");
    }

    const article = await updateArticle(id, update);
    return successResponse(article);
  });
}

// ---------------------------------------------------------------------------
// DELETE /api/admin/articles/[id]
// ---------------------------------------------------------------------------

/**
 * Delete an article by ID.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Rate limit: 30 requests/minute/IP
  const rateLimitResult = await checkRateLimit(request, "admin:write");
  if (rateLimitResult) {
    return rateLimitResult;
  }

  return handleService(async () => {
    await requireAdmin();
    const { id } = await params;
    await deleteArticle(id);
    return successResponse({});
  });
}
