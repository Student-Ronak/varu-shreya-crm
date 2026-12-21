"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Phone,
  ShieldCheck,
} from "lucide-react";

type DriverLoginResponse = {
  success: boolean;
  message?: string;
  driver?: { id: number };
};

export default function DriverLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    api<DriverLoginResponse>("/api/driver-auth/me")
      .then((r) => {
        if (live && r.success && r.driver) router.replace("/driver/dashboard");
      })
      .catch(() => {})
      .finally(() => {
        if (live) setChecking(false);
      });
    return () => {
      live = false;
    };
  }, [router]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const result = await api<DriverLoginResponse>("/api/driver-auth/login", {
        method: "POST",
        body: JSON.stringify({ phone: phone.trim(), password }),
      });
      if (!result.success) throw new Error(result.message || "Login failed");
      const session = await api<DriverLoginResponse>("/api/driver-auth/me");
      if (!session.success || !session.driver)
        throw new Error(
          "Login succeeded but session could not be verified. Please check browser cookies.",
        );
      router.replace("/driver/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="vdp-login">
      <div className="vdp-login-wrap">
        <div className="vdp-login-cover">
          <Link href="/driver" className="vdp-login-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/varu-shreya-logo.webp" alt="Varu Shreya" />
            <span>
              VARU SHREYA<small>TOURS & TRAVELS</small>
            </span>
          </Link>
          <div className="vdp-login-intro">
            <span className="vdp-eyebrow">DRIVER PORTAL</span>
            <h1>
              Every journey
              <br />
              starts here.
            </h1>
            <p>Travel smarter. Stay connected.</p>
          </div>
          <div className="vdp-login-landscape" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
        <section className="vdp-login-panel">
          <div className="vdp-login-badge">
            <LockKeyhole size={21} />
          </div>
          <span className="vdp-eyebrow">WELCOME BACK</span>
          <h2>Driver Login</h2>
          <p className="vdp-muted">
            Sign in using your registered mobile number.
          </p>
          {checking ? (
            <p className="vdp-checking" role="status">
              Checking session…
            </p>
          ) : (
            <form className="vdp-form" onSubmit={login}>
              <label htmlFor="vdp-phone">Mobile Number</label>
              <div className="vdp-input">
                <Phone size={19} />
                <input
                  id="vdp-phone"
                  inputMode="tel"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Enter mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
              <label htmlFor="vdp-password">Password</label>
              <div className="vdp-input">
                <LockKeyhole size={19} />
                <input
                  id="vdp-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className="vdp-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {error && (
                <div className="vdp-error" role="alert">
                  {error}
                </div>
              )}
              <button className="vdp-primary" type="submit" disabled={loading}>
                {loading ? "Signing in…" : "Sign In to Driver Portal"}
                <ArrowRight size={19} />
              </button>
            </form>
          )}
          <p className="vdp-login-help">
            <ShieldCheck size={16} /> Login credentials are provided by your
            administrator.
          </p>
        </section>
      </div>
    </main>
  );
}
