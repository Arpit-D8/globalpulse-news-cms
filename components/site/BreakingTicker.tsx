import Link from "next/link";
import { FaBolt } from "react-icons/fa6";
import type { Article } from "@/lib/types";

type BreakingTickerProps = {
  articles: Article[];
};

export function BreakingTicker({ articles }: BreakingTickerProps) {
  const items =
    articles.length > 0
      ? articles
      : [
          {
            _id: "empty",
            title: "Breaking desk ready. Publish a breaking article from admin.",
            slug: "",
          },
        ];

  return (
    <section className="border-y border-red-800 bg-red-700 text-white">
      <div className="mx-auto grid min-w-0 max-w-7xl grid-cols-[auto_minmax(0,1fr)] items-center px-2 sm:px-4">
        <div className="inline-flex shrink-0 items-center gap-2 bg-neutral-950 px-2.5 py-3 text-xs font-black uppercase sm:px-3 sm:text-sm">
          <FaBolt aria-hidden="true" className="text-amber-300" />
          Breaking
        </div>
        <div className="ticker-mask min-w-0 overflow-hidden pl-3">
          <div className="ticker-track flex w-max items-center gap-8 py-3 text-xs font-semibold sm:text-sm">
            {[...items, ...items].map((article, index) =>
              article.slug ? (
                <Link
                  key={`${article._id}-${index}`}
                  href={`/articles/${article.slug}`}
                  className="whitespace-nowrap hover:underline"
                >
                  {article.title}
                </Link>
              ) : (
                <span key={`${article._id}-${index}`} className="whitespace-nowrap">
                  {article.title}
                </span>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
