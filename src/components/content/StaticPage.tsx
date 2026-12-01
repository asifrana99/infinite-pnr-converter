import { Breadcrumbs } from "@/components/directory/Breadcrumbs";

/** Layout for About, Help, Privacy, Terms and Contact: breadcrumb, title, readable text column. */
export function StaticPage({
  title,
  path,
  intro,
  updated,
  children,
}: {
  title: string;
  path: string;
  intro?: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: title, path },
        ]}
      />
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-navy">{title}</h1>
      {intro && <p className="mt-3 text-lg text-slate-700">{intro}</p>}
      {updated && <p className="mt-2 text-sm text-slate-500">Last updated {updated}</p>}
      <div className="mt-8 space-y-4 text-slate-800 [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-navy [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-navy [&_li]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ul]:list-disc [&_ul]:space-y-1 [&_code]:rounded [&_code]:bg-white [&_code]:px-1 [&_code]:font-mono [&_code]:text-sm">
        {children}
      </div>
    </main>
  );
}
