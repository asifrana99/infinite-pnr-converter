import { PageHero } from "@/components/layout/PageHero";

/** Layout for About, Help, Privacy, Terms and Contact: navy header, readable text column. */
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
    <>
      <PageHero
        title={title}
        width="max-w-3xl"
        intro={intro}
        crumbs={[
          { name: "Home", path: "/" },
          { name: title, path },
        ]}
      >
        {updated && <p className="mt-3 text-sm text-blue-200">Last updated {updated}</p>}
      </PageHero>
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="space-y-4 text-slate-800 [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 [&_code]:rounded [&_code]:bg-white [&_code]:px-1 [&_code]:font-mono [&_code]:text-sm [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-navy [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-navy [&_li]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ul]:list-disc [&_ul]:space-y-1 [&>h2:first-child]:mt-0">
          {children}
        </div>
      </main>
    </>
  );
}
