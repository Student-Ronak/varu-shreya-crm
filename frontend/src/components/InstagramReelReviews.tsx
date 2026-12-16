"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import { Autoplay } from "swiper/modules";
import { ChevronLeft, ChevronRight } from "lucide-react";

import "swiper/css";

type Reel = {
  id: number;
  instagramUrl: string;
  isActive: boolean;
  sortOrder: number;
};

// Demo data. Later this will come from Node.js API.
const demoReels: Reel[] = [
  {
    id: 1,
    instagramUrl: "https://www.instagram.com/reels/DfzdXuqtx5t/",
    isActive: true,
    sortOrder: 1,
  },
];

// Accept standard Instagram reel URLs.
function getReelShortcode(input: string): string | null {
  try {
    const url = new URL(input.trim());

    if (
      !["instagram.com", "www.instagram.com"].includes(
        url.hostname.toLowerCase(),
      )
    ) {
      return null;
    }

    const match = url.pathname.match(/^\/(?:reel|reels)\/([A-Za-z0-9_-]+)\/?$/);

    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

type PreparedReel = Reel & {
  shortcode: string;
  embedUrl: string;
};


function ReelCard({ reel }: { reel: PreparedReel }) {
  return (
    <div className="group relative w-full overflow-hidden rounded-[16px] border border-[#e0e6ec] bg-black">
      <div className="relative aspect-[9/16] w-full overflow-hidden bg-black">
        <iframe
          src={reel.embedUrl}
          title={`Instagram Reel ${reel.id}`}
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          scrolling="no"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute border-0"
          style={{
            top: "-55px",
            left: "-2%",
            width: "104%",
            height: "calc(100% + 420px)",
          }}
        />

        {/* Bottom crop mask */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-black" />
      </div>
    </div>
  );
}


export default function InstagramReelReviews({
  reels = demoReels,
}: {
  reels?: Reel[];
}) {
  const [mounted, setMounted] = useState(false);

  const swiperRef = useRef<SwiperType | null>(null);

  const items = useMemo<PreparedReel[]>(() => {
    return [...reels]
      .filter((reel) => reel.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((reel) => {
        const shortcode = getReelShortcode(reel.instagramUrl);

        if (!shortcode) return null;

        return {
          ...reel,
          shortcode,
          embedUrl: `https://www.instagram.com/reel/${shortcode}/embed/`,
        };
      })
      .filter((reel): reel is PreparedReel => reel !== null);
  }, [reels]);

  // Prevent Swiper prerender issues in Next.js 16.
  useEffect(() => {
    setMounted(true);
  }, []);

  if (items.length === 0) return null;

  return (
    <section
      id="instagram-reviews"
      aria-labelledby="instagram-reels-heading"
      className="bg-[#f6f8fa] py-10 md:py-14"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Section heading */}
        <div className="mb-7 text-center">
          <h2
            id="instagram-reels-heading"
            className="font-display text-[25px] font-bold leading-tight text-[#102941] sm:text-[29px]"
          >
            Journeys Through <span className="text-[#bc8935]">Their Lens</span>
          </h2>

          <p className="mt-2 text-[13px] text-slate-500">
            Travel moments shared on Instagram.
          </p>
        </div>

        {/* Stable server-rendered placeholder */}
        {!mounted ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.slice(0, 4).map((reel) => (
              <div
                key={reel.id}
                className="aspect-[9/16] animate-pulse rounded-[16px] bg-[#e4e9ef]"
              />
            ))}
          </div>
        ) : (
          <>
            <Swiper
              modules={[Autoplay]}
              onSwiper={(instance) => {
                swiperRef.current = instance;
              }}
              slidesPerView={1}
              spaceBetween={16}
              speed={550}
              grabCursor
              watchOverflow
              autoplay={
                items.length > 1
                  ? {
                      delay: 10000,
                      disableOnInteraction: false,
                      pauseOnMouseEnter: true,
                    }
                  : false
              }
              breakpoints={{
                640: {
                  slidesPerView: 2,
                  spaceBetween: 16,
                },
                1024: {
                  slidesPerView: 3,
                  spaceBetween: 18,
                },
                1280: {
                  slidesPerView: 4,
                  spaceBetween: 20,
                },
              }}
              className="!overflow-hidden"
            >
              {items.map((reel) => (
                <SwiperSlide key={reel.id} className="!h-auto">
                  <ReelCard reel={reel} />
                </SwiperSlide>
              ))}
            </Swiper>

            {/* Slider navigation */}
            {items.length > 1 && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  aria-label="Previous reels"
                  onClick={() => swiperRef.current?.slidePrev()}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dce4eb] bg-white text-[#102941] transition hover:border-[#c69b45] hover:text-[#b98534]"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  type="button"
                  aria-label="Next reels"
                  onClick={() => swiperRef.current?.slideNext()}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dce4eb] bg-white text-[#102941] transition hover:border-[#c69b45] hover:text-[#b98534]"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
