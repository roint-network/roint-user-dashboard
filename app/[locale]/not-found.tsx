import { SiteFooter } from "@/app/components/SiteFooter";
import { SiteHeader } from "@/app/components/SiteHeader";
import Link from "@/app/i18n/Link";
import { getMessages } from "@/app/i18n/server";

export default async function NotFound() {
  const m = (await getMessages()).notFound;
  return (
    <>
      <SiteHeader />
      <main className="site-shell">
        <div className="container">
          <header className="page-head">
            <p className="eyebrow">404</p>
            <h1>{m.title}</h1>
            <p className="lead">{m.lead}</p>
            <div className="button-row">
              <Link href="/" className="button button--primary">{m.home}</Link>
              <Link href="/docs/quickstart" className="button button--secondary">{m.docs}</Link>
            </div>
          </header>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
