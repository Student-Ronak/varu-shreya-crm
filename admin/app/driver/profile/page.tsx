"use client";
import DriverBackButton from "../_components/DriverBackButton";
import { Phone, Mail, IdCard, ShieldCheck, UserRound } from "lucide-react";
import { DriverShell, DriverStatus } from "@/components/driver/DriverShell";
export default function DriverProfile() {
  return <DriverShell title="My Profile">{driver => <><div className="vdp-page-back-row"><DriverBackButton fallback="/driver/dashboard" label="Back" /></div><section className="vdp-profile-hero"><div className="vdp-profile-avatar"><UserRound size={34}/></div><h2>{driver.name}</h2><span>Driver ID #{driver.id}</span><DriverStatus availability={driver.availability}/></section><section className="vdp-card vdp-profile-details"><h2>Personal Information</h2><dl><div><dt><Phone size={18}/> Mobile Number</dt><dd>{driver.phone}</dd></div><div><dt><Mail size={18}/> Email Address</dt><dd>{driver.email || "Not provided"}</dd></div><div><dt><IdCard size={18}/> Driver Type</dt><dd>{driver.driver_type || "Not specified"}</dd></div><div><dt><ShieldCheck size={18}/> Account Status</dt><dd>{driver.is_active === false || driver.is_active === 0 ? "Inactive" : "Active"}</dd></div></dl></section><p className="vdp-profile-footnote">For changes to your profile or credentials, contact your administrator.</p></>}</DriverShell>;
}
