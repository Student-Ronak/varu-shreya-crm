"use client";
import { ChartNoAxesColumnIncreasing, LockKeyhole } from "lucide-react";
import { DriverShell } from "@/components/driver/DriverShell";
export default function DriverEarnings() {
  return <DriverShell title="Earnings & Payments">{() => <><div className="vdp-earnings-banner"><span className="vdp-eyebrow">MY EARNINGS</span><h2>Payment Overview</h2><p>See your verified driver payment details in one place.</p><ChartNoAxesColumnIncreasing className="vdp-earnings-art" size={75}/></div><div className="vdp-earnings-grid"><div className="vdp-number-card"><span>Received</span><strong>—</strong><small>Awaiting integration</small></div><div className="vdp-number-card"><span>Pending</span><strong>—</strong><small>Awaiting integration</small></div></div><section className="vdp-card vdp-section"><div className="vdp-section-head"><h2>Recent Payments</h2></div><div className="vdp-empty"><span className="vdp-empty-icon"><LockKeyhole size={25}/></span><h3>Payment data not available yet</h3><p>Real earnings will appear here when driver-specific settlements and payment APIs are connected. No estimated amounts are shown.</p></div></section></>}</DriverShell>;
}
