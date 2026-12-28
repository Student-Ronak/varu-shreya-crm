"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronRight, MapPin, MessageCircle, Users, Luggage, Snowflake } from "lucide-react";
import { TaxiPhoto, fareText, routeHref, taxiEnquiryUrl, type Taxi } from "@/components/TaxiFleetSection";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

export default function TaxiDetailsPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const [taxi, setTaxi] = useState<Taxi | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    fetch(`${API_BASE}/api/public/taxi-fleet/${encodeURIComponent(slug)}`, {
      cache: "no-store", signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error("Unable to load taxi");
      const data = await response.json();
      if (!data.success || !data.taxi) throw new Error("Invalid taxi response");
      if (!controller.signal.aborted) {
        setTaxi(data.taxi); setStatus("ready");
      }
    }).catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [slug]);

  if (status !== "ready" || !taxi) {
    return <main className="container-xl min-h-[50vh] py-14 text-center text-sm text-slate-500">
      {status === "error" ? <><p>Taxi details unavailable.</p><Link className="mt-3 inline-block font-semibold text-[#102941]" href="/#taxi-fleet">Back to taxi fleet</Link></> : "Loading taxi details…"}
    </main>;
  }

  const enquiry = taxiEnquiryUrl(taxi);
  return <main className="bg-white pb-12">
    <section className="relative isolate overflow-hidden bg-[#102941] py-12 text-center text-white">
      {/* Reuse the existing destination photo as breadcrumb background. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1600&q=80" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-[#102941]/80" />
      <h1 className="text-[29px] font-bold sm:text-[36px]">{taxi.car_name}</h1>
      <nav aria-label="Breadcrumb" className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-white/80">
        <Link href="/">Home</Link><ChevronRight size={13}/><Link href="/#taxi-fleet">Taxi Fleet</Link><ChevronRight size={13}/><span aria-current="page">{taxi.car_name}</span>
      </nav>
    </section>
    <div className="container-xl grid gap-6 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <article className="h-fit overflow-hidden rounded-xl border border-[#dce3e9]">
        <TaxiPhoto key={taxi.image || "no-image"} taxi={taxi}/>
        <div className="border-t border-slate-100 p-5">
          <h2 className="text-xl font-bold text-[#102941]">{taxi.car_name}</h2>
          {taxi.car_model && <p className="mt-1 text-sm text-slate-500">{taxi.car_model}</p>}
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center text-xs text-[#102941]">
            <span><Users size={17} className="mx-auto mb-1 text-[#b88a2e]"/>{taxi.seating_capacity} Seats</span>
            <span><Luggage size={17} className="mx-auto mb-1 text-[#b88a2e]"/>{taxi.luggage_capacity} Bags</span>
            <span><Snowflake size={17} className="mx-auto mb-1 text-[#b88a2e]"/>{taxi.ac_type === "ac" ? "AC" : "Non AC"}</span>
          </div>
          {taxi.car_description && <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">{taxi.car_description}</p>}
          <a href={enquiry} target={enquiry.startsWith("https://wa.me/") ? "_blank" : undefined} rel="noopener noreferrer" className="mt-5 flex h-11 items-center justify-center gap-2 rounded-lg bg-[#102941] text-sm font-semibold text-white"><MessageCircle size={16}/> Enquire Now</a>
        </div>
      </article>
      <section className="min-w-0">
        <h2 className="text-xl font-bold text-[#102941]">Available Routes ({taxi.route_count})</h2>
        <p className="mt-1 text-xs text-slate-500">Choose a route to view all available fares and inclusions.</p>
        <div className="mt-4 grid gap-3">
          {taxi.routes.map(route => <Link key={route.route_id} href={routeHref(route)} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce3e9] p-4 hover:border-[#c7a35e]">
            <div className="min-w-0"><h3 className="flex items-center gap-2 text-sm font-bold text-[#102941]"><MapPin size={16} className="shrink-0 text-[#b88a2e]"/>{route.route_name}</h3>
            {route.distance_km != null && <p className="mt-1 pl-6 text-xs text-slate-500">{Number(route.distance_km)} km</p>}</div>
            <div className="flex items-center gap-3"><div className="text-right"><p className="text-[10px] text-slate-500">Base fare</p><p className="text-sm font-bold text-[#102941]">{fareText(route)}</p></div><ArrowRight size={16} className="text-[#b88a2e]"/></div>
          </Link>)}
        </div>
      </section>
    </div>
  </main>;
}
