import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function TravelSearchBreadcrumb({
  kind,
}: {
  kind: "hotel" | "flight";
}) {
  const hotel = kind === "hotel";
  return (
    <section className="relative isolate overflow-hidden bg-[#102941] pb-12 pt-8 text-white sm:pb-[92px] sm:pt-10">
      {/* Same travel photograph already used by the existing public Hotels breadcrumb. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1800&q=80"
        alt=""
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        fetchPriority="high"
      />
      <div className="absolute inset-0 -z-10 bg-[#071c30]/75" />
      <div className="container-xl relative">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-medium text-white/90 [text-shadow:none]"
        >
          <Link href="/" className="hover:text-[#f3c56d]">
            Home
          </Link>
          <ChevronRight size={13} className="text-[#e1bd73]" />
          {hotel && (
            <>
              <Link href="/hotels" className="hover:text-[#f3c56d]">
                Hotels
              </Link>
              <ChevronRight size={13} className="text-[#e1bd73]" />
            </>
          )}
          <span aria-current="page">{hotel ? "Search Hotels" : "Flights"}</span>
        </nav>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1
              className="text-[31px] font-bold leading-tight tracking-[-0.025em] text-white sm:text-[40px] [text-shadow:none]"
              style={{ fontWeight: 700 }}
            >
              {hotel ? "Find your perfect stay" : "Find your next flight"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-white/90">
              {hotel
                ? "Explore hotels, compare rates and plan your next trip."
                : "Compare domestic and international flights, then enquire with our travel team."}
            </p>
          </div>
          {hotel && (
            <Link
              href="/hotels"
              className="rounded-lg border border-white/50 bg-[#102941]/35 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white hover:text-[#102941]"
            >
              Our partner hotels
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
