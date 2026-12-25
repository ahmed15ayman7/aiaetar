import { AccreditationsBar } from "@/components/home/accreditations-bar";
import { FeaturedPrograms } from "@/components/home/featured-programs";
import { Hero } from "@/components/home/hero";
import { ImsBanner } from "@/components/home/ims-banner";
import { LatestNews } from "@/components/home/latest-news";
import { Testimonials } from "@/components/home/testimonials";
import { WhyUs } from "@/components/home/why-us";
import { getCatalogue } from "@/lib/programs-api";

// The featured four come from the system's catalogue, read once and reused for everyone: this page keeps its static
// build and refreshes on the same fifteen minutes the API keeps its own copy. The programs page is the live one.
export const revalidate = 900;

export default async function HomePage() {
  const result = await getCatalogue({ revalidateSeconds: 900, perVisitor: false });

  return (
    <>
      <Hero programCount={result.ok ? result.catalogue.en.length : null} />
      <ImsBanner />
      <WhyUs />
      <FeaturedPrograms catalogue={result.ok ? result.catalogue : null} />
      <AccreditationsBar />
      <Testimonials />
      <LatestNews />
    </>
  );
}
