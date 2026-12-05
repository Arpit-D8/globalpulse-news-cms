import Link from "next/link";
import { FaRegNewspaper, FaUserShield, FaSearchengin } from "react-icons/fa6";
import { CategoryNav } from "./CategoryNav";

export function Header() {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="border-b border-neutral-100">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-2 sm:flex sm:justify-between">
          <span className="col-span-2 text-xs font-medium text-neutral-500 sm:col-span-1">
            Live newsroom updates
          </span>

          <form action="/search" method="GET" className="min-w-0 sm:mx-4 sm:flex-1 sm:max-w-xs">
            <div className="relative">
              <input
                type="search"
                name="q"
                placeholder="Search news..."
                aria-label="Search news"
                className="w-full rounded-full border border-neutral-200 bg-neutral-50 py-2 pr-9 pl-4 text-xs font-semibold text-neutral-800 outline-none transition focus:border-red-700 focus:bg-white focus:ring-2 focus:ring-red-100"
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition hover:text-red-700"
                aria-label="Search"
              >
                <FaSearchengin aria-hidden="true" className="text-xs" />
              </button>
            </div>
          </form>

          <Link
            href="/admin"
            className="inline-flex shrink-0 items-center justify-self-end gap-2 text-xs font-medium text-neutral-500 transition hover:text-red-700"
          >
            <FaUserShield aria-hidden="true" />
            Admin
          </Link>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:flex-row md:items-end md:justify-between md:py-5">
        <Link href="/" className="inline-flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center bg-red-700 text-white sm:size-12">
            <FaRegNewspaper aria-hidden="true" className="text-2xl" />
          </span>
          <span className="min-w-0">
            <span className="block text-[clamp(1.45rem,6vw,2.25rem)] font-black uppercase leading-none tracking-normal text-neutral-950">
              VIDARBHA PRINT
            </span>
            <span className="mt-1 block text-xs font-semibold uppercase tracking-[0.18em] text-red-700 sm:text-sm">
              News Network
            </span>
          </span>
        </Link>

        <CategoryNav />
      </div>
    </header>
  );
}
