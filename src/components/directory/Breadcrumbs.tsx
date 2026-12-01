import Link from "next/link";
import { breadcrumbLd } from "@/lib/site";
import { JsonLd } from "./JsonLd";

/** Breadcrumb trail + BreadcrumbList JSON-LD. `tone="dark"` for use on navy page headers. */
export function Breadcrumbs({
  items,
  tone = "light",
}: {
  items: { name: string; path: string }[];
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <>
      <nav aria-label="Breadcrumb" className={`text-sm ${dark ? "text-blue-100" : "text-slate-600"}`}>
        <ol className="flex flex-wrap items-center gap-1.5">
          {items.map((it, i) => (
            <li key={it.path} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden>›</span>}
              {i < items.length - 1 ? (
                <Link
                  href={it.path}
                  className={`underline-offset-4 hover:underline ${dark ? "text-white" : "text-brand"}`}
                >
                  {it.name}
                </Link>
              ) : (
                <span aria-current="page" className={dark ? "text-blue-100" : "text-slate-800"}>
                  {it.name}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(items)} />
    </>
  );
}
