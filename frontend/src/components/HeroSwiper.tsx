"use client";

import { useEffect, useState, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Autoplay, Pagination, A11y } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";

import "swiper/css";
import "swiper/css/pagination";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const BANNER_API = `${API_URL}/api/public/banners/home`;
const BANNER_UPLOAD_URL = `${API_URL}/uploads/banners`;

type Banner = {
  id: number;
  content: string | null;
  banner_type: number;
  media_type: "image" | "video";
  image: string | null;
  video: string | null;
};

function getMediaUrl(filename: string) {
  return `${BANNER_UPLOAD_URL}/${encodeURIComponent(filename)}`;
}

// ====================================
// HERO SLIDE
// ====================================

function HeroSlide({
  banner,
  index,
  isActive,
}: {
  banner: Banner;
  index: number;
  isActive: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    if (isActive) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isActive]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#17334a]">
      {banner.media_type === "image" && banner.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={getMediaUrl(banner.image)}
          alt={banner.content || `Varu Shreya Travel Banner ${index + 1}`}
          loading={index === 0 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "auto"}
          draggable={false}
          className="block h-full w-full object-contain object-center"
        />
      )}

      {banner.media_type === "video" && banner.video && (
        <video
          ref={videoRef}
          src={getMediaUrl(banner.video)}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={banner.content || "Travel banner video"}
          className="block h-full w-full object-contain object-center"
        />
      )}
    </div>
  );
}

// ====================================
// HERO SWIPER
// ====================================

export default function HeroSwiper() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  const swiperRef = useRef<SwiperType | null>(null);

  // ====================================
  // DETECT MOBILE SCREEN
  // ====================================

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");

    const updateScreen = () => {
      setIsMobile(mediaQuery.matches);
    };

    updateScreen();

    mediaQuery.addEventListener("change", updateScreen);

    return () => {
      mediaQuery.removeEventListener("change", updateScreen);
    };
  }, []);

  // ====================================
  // FETCH ALL BANNERS
  // ====================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchBanners() {
      try {
        const response = await fetch(BANNER_API, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to fetch banners");
        }

        const data = await response.json();

        if (!data.success || !Array.isArray(data.banners)) {
          throw new Error("Invalid banner response");
        }

        const validBanners = data.banners.filter(
          (banner: Banner) =>
            (banner.media_type === "image" && banner.image) ||
            (banner.media_type === "video" && banner.video),
        );

        setBanners(validBanners);
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Hero banner error:", error);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchBanners();

    return () => controller.abort();
  }, []);

  // ====================================
  // FILTER DEVICE WISE BANNERS
  // ====================================

  const mobileBanners = banners.filter(
    (banner) => Number(banner.banner_type) === 1,
  );

  const desktopBanners = banners.filter(
    (banner) => Number(banner.banner_type) === 2,
  );

  const filteredBanners = isMobile
    ? mobileBanners.length > 0
      ? mobileBanners
      : desktopBanners
    : desktopBanners;

  const multipleBanners = filteredBanners.length > 1;

  const aspectClass =
    isMobile && mobileBanners.length > 0 ? "aspect-[5/4]" : "aspect-[8/3]";

  // ====================================
  // LOADING
  // ====================================

  if (loading) {
    return (
      <section
        aria-label="Loading travel banners"
        aria-busy="true"
        className="w-full aspect-[5/4] md:aspect-[8/3] animate-pulse bg-[#17334a]"
      />
    );
  }

  if (!filteredBanners.length) {
    return null;
  }

  return (
    <section
      aria-label="Featured travel destinations"
      className={`hero-swiper relative isolate w-full overflow-hidden bg-[#17334a] ${aspectClass}`}
    >
      <Swiper
        key={isMobile ? "mobile-swiper" : "desktop-swiper"}
        modules={[Autoplay, Pagination, A11y]}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        slidesPerView={1}
        loop={multipleBanners}
        speed={650}
        autoplay={
          multipleBanners
            ? {
                delay: 4800,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }
            : false
        }
        pagination={
          multipleBanners
            ? {
                clickable: true,
              }
            : false
        }
        observer
        observeParents
        className="h-full w-full"
      >
        {filteredBanners.map((banner, index) => (
          <SwiperSlide key={banner.id}>
            {({ isActive }) => (
              <HeroSlide banner={banner} index={index} isActive={isActive} />
            )}
          </SwiperSlide>
        ))}
      </Swiper>

      {/* DESKTOP NAVIGATION */}

      {multipleBanners && (
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() => swiperRef.current?.slidePrev()}
            className="absolute left-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/50 md:flex lg:left-8"
          >
            <ChevronLeft size={21} />
          </button>

          <button
            type="button"
            aria-label="Next banner"
            onClick={() => swiperRef.current?.slideNext()}
            className="absolute right-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/50 md:flex lg:right-8"
          >
            <ChevronRight size={21} />
          </button>
        </>
      )}

      <style jsx global>{`
        .hero-swiper .swiper {
          width: 100%;
          height: 100%;
        }

        .hero-swiper .swiper-slide {
          width: 100%;
          height: 100%;
        }

        .hero-swiper .swiper-pagination {
          bottom: 16px;
        }

        .hero-swiper .swiper-pagination-bullet {
          width: 7px;
          height: 7px;
          margin: 0 4px !important;
          background: white;
          opacity: 0.65;
          transition: all 0.3s ease;
        }

        .hero-swiper .swiper-pagination-bullet-active {
          width: 23px;
          border-radius: 999px;
          background: #f3bf42;
          opacity: 1;
        }

        @media (max-width: 767px) {
          .hero-swiper .swiper-pagination {
            bottom: 8px;
          }

          .hero-swiper .swiper-pagination-bullet {
            width: 5px;
            height: 5px;
          }

          .hero-swiper .swiper-pagination-bullet-active {
            width: 15px;
          }
        }
      `}</style>
    </section>
  );
}
