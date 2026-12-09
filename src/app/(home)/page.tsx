import Hero from "@/app/components/home/Hero";
import HowItWorks from "@/app/components/home/HowItWorks";
import PopularProcedures from "@/app/components/home/PopularProcedures";
import CallToAction from "@/app/components/home/CallToAction";
import ExploreClinicsSection from "@/app/components/home/ExploreClinicsSection";

export default function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <PopularProcedures />
      <CallToAction />
      <ExploreClinicsSection />
    </>
  );
}
