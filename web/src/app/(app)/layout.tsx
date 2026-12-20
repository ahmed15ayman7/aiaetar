import { AssistantWidget } from "@/components/assistant/assistant-widget";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      {/* overflow-x-clip: the entrance animations start up to 60px off-position, which
          would otherwise widen the document and give every page a sideways scrollbar. */}
      <main id="main-content" className="flex-1 overflow-x-clip">
        {children}
      </main>
      <SiteFooter />
      <AssistantWidget />
    </>
  );
}
