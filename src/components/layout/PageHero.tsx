import { Breadcrumbs } from "@/components/directory/Breadcrumbs";

/** Navy page header with the route illustration, used by content and directory pages. */
export function PageHero({
  title,
  intro,
  crumbs,
  children,
  width = "max-w-site",
}: {
  title: string;
  intro?: React.ReactNode;
  crumbs: { name: string; path: string }[];
  children?: React.ReactNode;
  width?: string;
}) {
  return (
    <section aria-label={title} className="hero-bg print:hidden">
      <div className={`mx-auto ${width} px-4 pt-6 pb-10 sm:px-6 sm:pt-8 sm:pb-12`}>
        <Breadcrumbs items={crumbs} tone="dark" />
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
        {intro && <p className="mt-3 max-w-3xl text-base text-blue-100 sm:text-lg">{intro}</p>}
        {children}
      </div>
    </section>
  );
}
