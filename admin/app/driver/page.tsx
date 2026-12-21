"use client";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
export default function DriverWelcomePage() {
  return (
    <main className="vdp-welcome">
      <div className="vdp-welcome-inner">
        <div className="vdp-welcome-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/varu-shreya-logo.webp" alt="Varu Shreya" />
          {/* <span>
            VARU SHREYA<small>TOURS & TRAVELS</small>
          </span> */}
        </div>
        <div className="vdp-scenery">
          <span className="vdp-hill one" />
          <span className="vdp-hill two" />
          <span className="vdp-hill three" />
          <span className="vdp-road" />
        </div>
        <section className="vdp-welcome-copy">
          <span className="vdp-eyebrow">PREMIUM DRIVER EXPERIENCE</span>
          <h1>
            Your journey.
            <br />
            <em>Beautifully managed.</em>
          </h1>
          <p>Trips, availability and your driver profile, all in one place.</p>
          <span className="vdp-welcome-trust">
            <ShieldCheck size={16} /> Secure driver access
          </span>
          <Link className="vdp-primary vdp-welcome-cta" href="/driver/login">
            Get Started <ArrowRight size={20} />
          </Link>
        </section>
      </div>
    </main>
  );
}
