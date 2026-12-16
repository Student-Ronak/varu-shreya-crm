"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

import {
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Plane,
  PlaneTakeoff,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";

import "./login.css";

export default function LoginPage() {
  const router = useRouter();

  // ==========================================
  // AUTH CONTEXT
  // ==========================================

  const { admin, loading: authLoading, refresh } = useAuth();

  // ==========================================
  // STATES
  // ==========================================

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // ALREADY LOGGED IN REDIRECT
  // ==========================================

  useEffect(() => {
    if (!authLoading && admin) {
      router.replace("/dashboard");
    }
  }, [admin, authLoading, router]);

  // ==========================================
  // LOGIN SUBMIT
  // ==========================================

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      // STEP 1: Login API

      const response = await api<{ success: boolean }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      if (!response.success) {
        throw new Error("Login failed");
      }

      // STEP 2: Verify session and load dynamic permissions

      const authenticated = await refresh();

      if (!authenticated) {
        throw new Error(
          "Login successful, but session verification failed. Please check cookies.",
        );
      }

      // STEP 3: Redirect to Dashboard

      router.replace("/dashboard");
    } catch (err) {
      console.error("Login error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to login. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // AUTHENTICATION LOADING / REDIRECT
  // ==========================================

  if (authLoading || admin) {
    return (
      <main className="travel-login">
        <div
          style={{
            minHeight: "100dvh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
            fontSize: "16px",
          }}
        >
          {authLoading
            ? "Checking your session..."
            : "Redirecting to dashboard..."}
        </div>
      </main>
    );
  }

  // ==========================================
  // LOGIN PAGE UI
  // ==========================================

  return (
    <main className="travel-login">
      {/* ======================================
          ANIMATED BACKGROUND
      ====================================== */}

      <div className="travel-scene" aria-hidden="true">
        <div className="travel-sky" />
        <div className="travel-glow" />
        <div className="travel-sun" />

        <div className="travel-stars">
          {Array.from({ length: 18 }, (_, index) => (
            <span key={index} />
          ))}
        </div>

        <div className="travel-cloud cloud-one" />
        <div className="travel-cloud cloud-two" />
        <div className="travel-cloud cloud-three" />
        <div className="travel-cloud cloud-four" />

        <div className="travel-mountain mountain-back" />
        <div className="travel-mountain mountain-mid" />
        <div className="travel-mountain mountain-front" />

        <div className="travel-flight">
          <span className="travel-flight-trail" />
          <Plane size={27} strokeWidth={2} />
        </div>
      </div>

      <div className="travel-page-content">
        {/* ======================================
            HEADER / BRAND
        ====================================== */}

        <header className="travel-header">
          <div className="travel-brand">
            <div className="travel-brand-icon">
              <PlaneTakeoff size={25} strokeWidth={2.1} />
            </div>

            <div className="travel-brand-text">
              <strong>VARU SHREYA</strong>
              <span>TOURS & TRAVELS</span>
            </div>
          </div>

          <div className="travel-header-badge">
            <ShieldCheck size={15} />
            <span>Secure Admin Portal</span>
          </div>
        </header>

        {/* ======================================
            MAIN CONTENT
        ====================================== */}

        <div className="travel-main-content">
          {/* LEFT CONTENT */}

          <section className="travel-intro">
            <div className="travel-eyebrow">
              <span className="travel-live-dot" />
              YOUR TRAVEL MANAGEMENT WORKSPACE
            </div>

            <div className="travel-heading-wrap">
              <span className="travel-heading-small">
                Travel beyond limits.
              </span>

              <h1>
                EXPLORE
                <br />
                <span>HORIZONS.</span>
              </h1>
            </div>

            <div className="travel-intro-divider" />

            <h2>
              Every Journey Begins
              <br />
              With Great Management.
            </h2>

            <p>
              Manage bookings, drivers, tour packages, customers, commissions
              and invoices — all from one powerful workspace.
            </p>

            <div className="travel-features">
              <div className="travel-feature">
                <div className="travel-feature-icon">
                  <Sparkles size={17} />
                </div>
                <span>Smart Travel Operations</span>
              </div>

              <div className="travel-feature">
                <div className="travel-feature-icon">
                  <ShieldCheck size={17} />
                </div>
                <span>Role-Based Access</span>
              </div>
            </div>
          </section>

          {/* ======================================
              RIGHT LOGIN CARD
          ====================================== */}

          <section className="travel-form-side">
            <div className="travel-glass-card">
              <div className="travel-card-decoration" />

              <div className="travel-card-top">
                <div className="travel-lock-icon">
                  <LockKeyhole size={22} />
                </div>

                <span className="travel-admin-label">ADMIN LOGIN</span>
              </div>

              <h2>Welcome Back!</h2>

              <p className="travel-card-subtitle">
                Sign in to continue your journey.
              </p>

              {/* LOGIN FORM */}

              <form onSubmit={submit} className="travel-login-form">
                {/* EMAIL */}

                <div className="travel-field">
                  <label htmlFor="email">Email Address</label>

                  <div className="travel-input-wrap">
                    <Mail size={18} />

                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      autoComplete="username"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                {/* PASSWORD */}

                <div className="travel-field">
                  <label htmlFor="password">Password</label>

                  <div className="travel-input-wrap">
                    <LockKeyhole size={18} />

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      disabled={loading}
                      required
                    />

                    <button
                      type="button"
                      className="travel-eye-button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                {/* ERROR */}

                {error && (
                  <div className="travel-error" role="alert">
                    {error}
                  </div>
                )}

                {/* SUBMIT */}

                <button
                  type="submit"
                  className="travel-submit"
                  disabled={loading}
                >
                  <span>
                    {loading ? "Signing in..." : "Sign In to Dashboard"}
                  </span>

                  {!loading && <ArrowRight size={19} />}

                  {loading && <span className="travel-spinner" />}
                </button>
              </form>

              <div className="travel-card-bottom">
                <ShieldCheck size={15} />

                <span>Secure access for authorized staff only</span>
              </div>
            </div>

            <p className="travel-side-caption">
              VARU SHREYA · TRAVEL MANAGEMENT SYSTEM
            </p>
          </section>
        </div>

        {/* ======================================
            FOOTER
        ====================================== */}

        <footer className="travel-footer">
          <span>© Varu Shreya Tours & Travels</span>

          <span>Designed for seamless travel operations</span>
        </footer>
      </div>
    </main>
  );
}
