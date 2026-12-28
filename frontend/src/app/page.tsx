import SearchWidget from "@/components/SearchWidget";
import HeroSwiper from "@/components/HeroSwiper";
import PopularRoutes from "@/components/PopularRoutes";
import PopularPackages from "@/components/PopularPackages";
import PopularPackages1 from "@/components/PopularPackages1";
import BlogSection from "@/components/BlogSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import InstagramReelReviews from "@/components/InstagramReelReviews";
import WhyChooseVaruShreya from "@/components/WhyChooseVaruShreya";
import TrustedPartners from "@/components/TrustedPartners";
import TaxiFleetSection from "@/components/TaxiFleetSection";
import PopularHotels from "@/components/PopularHotels";
export default function Home() {
  return (
    <main>
      <HeroSwiper />
      <div className="container-xl relative z-20 -mt-[20px] pb-6 md:-mt-[103px]">
        <SearchWidget />
      </div>
      <PopularRoutes />
      <PopularPackages />
      <TaxiFleetSection />
      <TestimonialsSection />
      <PopularHotels />
      <PopularPackages1 />
      <BlogSection />
      <WhyChooseVaruShreya />
    </main>
  );
}
