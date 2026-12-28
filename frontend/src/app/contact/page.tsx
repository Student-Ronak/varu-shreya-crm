"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Plus,
  Minus,
} from "lucide-react";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

function phoneHref(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `tel:+91${digits}`;
  if (digits.length >= 8 && digits.length <= 15) {
    return `tel:${value.trim().startsWith("+") || (digits.length === 12 && digits.startsWith("91")) ? "+" : ""}${digits}`;
  }
  return undefined;
}

function whatsappHref(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname)
    ) {
      return url.href;
    }
    return null;
  } catch {
    if (!/^[+\d\s()-]+$/.test(value)) return null;
    const digits = value.replace(/\D/g, "");
    const number = digits.length === 10 ? "91" + digits : digits;
    return /^[1-9]\d{7,14}$/.test(number) ? `https://wa.me/${number}` : null;
  }
}

type FAQ = { id?: number; question: string; answer: string };

type FormValues = {
  name: string;
  mobile: string;
  email: string;
  service: string;
  travelDate: string;
  travellers: string;
  message: string;
};
const initialForm: FormValues = {
  name: "",
  mobile: "",
  email: "",
  service: "",
  travelDate: "",
  travellers: "",
  message: "",
};

const inputClass =
  "h-[45px] w-full rounded-[10px] border border-[#dfe6ec] bg-white px-3.5 text-[13px] text-[#102941] outline-none transition focus:border-[#c29342] focus:ring-2 focus:ring-[#c29342]/10 placeholder:text-[#a1acb9]";
const labelClass = "mb-1.5 block text-[12px] font-semibold text-[#203a52]";
function getMapUrl(value?: string | null) {
  if (!value) return "";

  const match = value.match(/<iframe\b[^>]*?\s+src\s*=\s*["']([^"']+)["']/i);

  const src = (match?.[1] || value).trim().replace(/&amp;/g, "&");

  try {
    const url = new URL(src);

    if (
      url.protocol === "https:" &&
      url.hostname === "www.google.com" &&
      url.pathname === "/maps/embed" &&
      !url.username &&
      !url.password &&
      !url.port
    ) {
      return url.href;
    }
  } catch {
    return "";
  }

  return "";
}
export default function ContactPage() {
  const {
    details,
    loading: detailsLoading,
    error: detailsError,
  } = useWebsiteDetails();
  const mapUrl = getMapUrl(details?.map);
  const [form, setForm] = useState<FormValues>(initialForm);
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState(false);
  const [sending, setSending] = useState(false);
  const sendLock = useRef(false);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [faqLoading, setFaqLoading] = useState(true);
  const [faqError, setFaqError] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const phones = [
    { label: "Cab booking", value: details?.phone1 },
    {
      label: "Group and corporate travel, tie-ups, finance and insurance",
      value: details?.phone2,
    },
    { label: "Customised and retail tour packages", value: details?.phone3 },
    { label: "Complaints", value: details?.phone4 },
  ].filter((item): item is { label: string; value: string } =>
    Boolean(item.value),
  );

  const addresses = [
    ...new Set(
      [details?.address, details?.address1, details?.address2].filter(
        (value): value is string => Boolean(value),
      ),
    ),
  ];
  const email = details?.email;
  const whatsapp = whatsappHref(details?.whatsapp_url);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFaqs() {
      try {
        setFaqLoading(true);
        setFaqError(false);

        const response = await fetch(
          `${API_BASE}/api/public/tour-packages/faqs`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Unable to fetch FAQs");
        }

        const items = Array.isArray(data.faqs) ? data.faqs : [];

        if (!controller.signal.aborted) {
          setFaqs(items);
          setOpenFaq(items.length ? 0 : null);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setFaqError(true);
          setFaqs([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setFaqLoading(false);
        }
      }
    }

    loadFaqs();

    return () => controller.abort();
  }, []);

  function update(field: keyof FormValues, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setNotice("");
    setSuccess(false);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sendLock.current) return;
    setNotice("");
    setSuccess(false);

    if (!form.name.trim() || !/^[6-9]\d{9}$/.test(form.mobile)) {
      setNotice(
        "Please enter your name and a valid 10-digit Indian mobile number.",
      );
      return;
    }
    if (!form.service) {
      setNotice("Please select the service you are interested in.");
      return;
    }
    sendLock.current = true;
    setSending(true);

    try {
      const response = await fetch(`${API_BASE}/api/public/contact-enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          mobile: form.mobile,
          email: form.email.trim(),
          service: form.service,
          travel_date: form.travelDate,
          travellers: form.travellers,
          message: form.message.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok || data.success !== true) {
        setNotice(
          response.status === 400 && typeof data.message === "string"
            ? data.message
            : "Unable to submit enquiry. Please try again.",
        );
        return;
      }
      setSuccess(true);
      setNotice(
        "Thank you! Your enquiry has been submitted. Our travel team will contact you.",
      );
      setForm(initialForm);
    } catch {
      setNotice("Unable to submit enquiry. Please try again.");
    } finally {
      sendLock.current = false;
      setSending(false);
    }
  }

  return (
    <main className="bg-white">
      {/* Header & Footer remain provided by the existing app layout. */}
      <section
        className="relative flex min-h-[230px] items-center justify-center overflow-hidden bg-[#102941] text-white md:min-h-[265px]"
        aria-labelledby="contact-title"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=2000&q=85"
          alt="Taj Mahal travel destination in India"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#071b31]/70" />
        <div className="relative z-10 mx-auto max-w-[980px] px-5 py-9 text-center">
          <p className="inline-flex items-center rounded-full border border-[#e7b95f]/60 bg-[#d5a341]/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[.17em] text-[#f2ce85]">
            WE'RE HERE TO HELP
          </p>
          <h1
            id="contact-title"
            className="mt-3 font-display text-[27px] font-bold leading-tight sm:text-[33px] md:text-[37px]"
          >
            Contact <span className="text-[#f0bf5a]">Varu Shreya</span>
          </h1>
          <p className="mx-auto mt-2 max-w-[580px] text-[13px] leading-6 text-white/85">
            Have a travel question or a journey in mind? Share your plans and
            get in touch with our team.
          </p>
          <nav
            aria-label="Breadcrumb"
            className="mt-4 flex items-center justify-center gap-2 text-[12px] text-white/80"
          >
            <Link href="/" className="hover:text-[#f0bf5a]">
              Home
            </Link>
            <ChevronRight size={13} />
            <span aria-current="page" className="font-semibold text-white">
              Contact Us
            </span>
          </nav>
        </div>
      </section>

      <section
        className="py-12 md:py-16"
        aria-labelledby="contact-content-title"
      >
        <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-7 lg:px-9">
          <div className="mb-8 text-center">
            <h2
              id="contact-content-title"
              className="font-display mt-2 text-[25px] font-bold text-[#102941] sm:text-[29px]"
            >
              Lets plan your{" "}
              <span className="text-[#b98534]">next journey.</span>
            </h2>
            <p className="mt-2 text-[13px] text-[#63758a]">
              For packages, bookings and customised travel enquiries.
            </p>
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-[.85fr_1.15fr] lg:gap-8">
            {/* Contact info */}
            <div className="space-y-4">
              <div className="overflow-hidden rounded-[17px] border border-[#e2e7ed] bg-[#fbfcfd]">
                <div className="border-b border-[#e5eaf0] bg-[#fffaf0] px-6 py-5">
                  <h3 className="text-[18px] font-bold text-[#102941]">
                    Contact Information
                  </h3>
                  <p className="mt-1 text-[12px] leading-5 text-[#65758a]">
                    Reach out to our travel assistance team.
                  </p>
                </div>
                <div className="divide-y divide-[#e8edf1] px-6">
                  {detailsError && (
                    <p
                      className="py-3 text-[12px] text-[#8b652d]"
                      role="status"
                    >
                      Contact information is temporarily unavailable.
                    </p>
                  )}
                  {detailsLoading && (
                    <p
                      className="py-3 text-[12px] text-[#65758a]"
                      role="status"
                    >
                      Loading contact information...
                    </p>
                  )}
                  {phones.map(({ label, value }) => (
                    <div key={label} className="flex items-start gap-3 py-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#fff2dd] text-[#b98534]">
                        <Phone size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium leading-5 text-[#53677f]">
                          {label}
                        </p>
                        <a
                          href={phoneHref(value)}
                          className="mt-0.5 block break-words text-[15px] font-bold text-[#102941] hover:text-[#b98534]"
                        >
                          {value}
                        </a>
                      </div>
                    </div>
                  ))}
                  {!detailsLoading && !detailsError && !phones.length && (
                    <p className="py-4 text-[12px] text-[#65758a]">
                      Phone numbers will be updated.
                    </p>
                  )}
                  {email && (
                    <div className="flex gap-3 py-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#fff2dd] text-[#b98534]">
                        <Mail size={19} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium text-[#53677f]">
                          Email Us
                        </p>
                        <a
                          href={`mailto:${email}`}
                          className="mt-1 block break-all text-[14px] font-semibold text-[#102941] hover:text-[#b98534]"
                        >
                          {email}
                        </a>
                      </div>
                    </div>
                  )}
                  {addresses.length > 0 && (
                    <div className="flex gap-3 py-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#fff2dd] text-[#b98534]">
                        <MapPin size={19} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#102941]">
                          Office Address
                        </p>
                        <div className="mt-1 space-y-1.5">
                          {addresses.map((address) => (
                            <p
                              key={address}
                              className="whitespace-pre-line text-[12px] leading-6 text-[#53677f]"
                            >
                              {address}
                            </p>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-[14px] border border-[#e3e8ed] bg-white p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3f7fa] text-[#102941]">
                  <Headphones size={19} />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#102941]">
                    Travel Enquiry Assistance
                  </p>
                  <p className="mt-1 text-[12px] leading-6 text-[#66778b]">
                    For cabs, hotels, Tirth Yatra and holiday planning, describe
                    your requirements in the form.
                  </p>
                </div>
              </div>
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-[43px] items-center gap-2 rounded-[10px] border border-[#d4ab64] bg-white px-5 text-[12px] font-bold text-[#102941] hover:bg-[#fffaf0]"
                >
                  <MessageCircle size={17} className="text-[#b98534]" /> Chat on
                  WhatsApp <ArrowRight size={14} />
                </a>
              )}
            </div>

            {/* Enquiry form */}
            <div className="rounded-[17px] border border-[#e2e7ed] bg-white p-5 sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-3 border-b border-[#edf0f3] pb-5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#b98534]">
                    TELL US YOUR PLANS
                  </p>
                  <h3 className="mt-1 font-display text-[23px] font-bold text-[#102941] sm:text-[25px]">
                    Send a Travel Enquiry
                  </h3>
                  <p className="mt-1 text-[12px] leading-5 text-[#6d7d8e]">
                    Fill in your details and we'll help you explore your
                    options.
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff4e1] text-[#b98534]">
                  <Send size={19} />
                </span>
              </div>
              <form onSubmit={submit}>
                <fieldset
                  disabled={sending}
                  className="grid min-w-0 gap-4 disabled:opacity-70 sm:grid-cols-2"
                >
                  <div>
                    <label htmlFor="contact-name" className={labelClass}>
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="contact-name"
                      className={inputClass}
                      value={form.name}
                      onChange={(e) => update("name", e.target.value)}
                      placeholder="Your full name"
                      autoComplete="name"
                      maxLength={150}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-mobile" className={labelClass}>
                      Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <div className="flex overflow-hidden rounded-[10px] border border-[#dfe6ec] focus-within:border-[#c29342]">
                      <span className="flex items-center border-r border-[#e3e8ed] bg-[#f8fafb] px-3 text-[12px] font-bold text-[#102941]">
                        +91
                      </span>
                      <input
                        id="contact-mobile"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        className="h-[43px] min-w-0 flex-1 px-3 text-[13px] outline-none"
                        placeholder="10-digit mobile"
                        value={form.mobile}
                        maxLength={10}
                        onChange={(e) =>
                          update(
                            "mobile",
                            e.target.value.replace(/\D/g, "").slice(0, 10),
                          )
                        }
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="contact-email" className={labelClass}>
                      Email Address{" "}
                      <span className="font-normal text-[#8695a6]">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      className={inputClass}
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      maxLength={254}
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-service" className={labelClass}>
                      Interested Service <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="contact-service"
                      className={inputClass}
                      value={form.service}
                      onChange={(e) => update("service", e.target.value)}
                      required
                    >
                      <option value="">Select a service</option>
                      {[
                        "Cabs & Transfers",
                        "Hotels & Stays",
                        "Tirth Yatra",
                        "Holiday Packages",
                        "Other Travel Enquiry",
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="contact-date" className={labelClass}>
                      Preferred Travel Date{" "}
                      <span className="font-normal text-[#8695a6]">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="contact-date"
                      type="date"
                      className={inputClass}
                      value={form.travelDate}
                      onChange={(e) => update("travelDate", e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-travellers" className={labelClass}>
                      Travellers{" "}
                      <span className="font-normal text-[#8695a6]">
                        (optional)
                      </span>
                    </label>
                    <select
                      id="contact-travellers"
                      className={inputClass}
                      value={form.travellers}
                      onChange={(e) => update("travellers", e.target.value)}
                    >
                      <option value="">Select travellers</option>
                      {["1", "2", "3", "4", "5", "6", "7+"].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === "1" ? "Traveller" : "Travellers"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="contact-message" className={labelClass}>
                      Your Requirements{" "}
                      <span className="font-normal text-[#8695a6]">
                        (optional)
                      </span>
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      maxLength={5000}
                      className="w-full resize-y rounded-[10px] border border-[#dfe6ec] bg-white px-3.5 py-3 text-[13px] text-[#102941] outline-none focus:border-[#c29342]"
                      placeholder="Destination, boarding city, hotel preferences or any questions..."
                      value={form.message}
                      onChange={(e) => update("message", e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={sending}
                      className="flex h-[45px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#102941] px-5 text-[13px] font-semibold text-white hover:bg-[#1a4261]"
                    >
                      {sending ? "Submitting..." : "Send Enquiry"}{" "}
                      <ArrowRight size={16} />
                    </button>
                    <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-[#8190a1]">
                      <ShieldCheck size={13} className="text-[#b98534]" /> Your
                      details will be used to respond to your travel enquiry.
                    </p>
                    {notice && (
                      <p
                        role="status"
                        className={`mt-3 rounded-lg border px-3 py-2 text-[12px] leading-5 ${success ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"}`}
                      >
                        {notice}
                      </p>
                    )}
                  </div>
                </fieldset>
              </form>
            </div>
          </div>
        </div>
      </section>
      {/* GOOGLE MAP SECTION */}
      {mapUrl && (
        <section
          id="office-location"
          className="bg-white py-8 md:py-12"
          aria-label="Office location"
        >
          <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-7 lg:px-9">
            <div className="overflow-hidden rounded-[16px] border border-[#e2e7ed] bg-white">
              <iframe
                src={mapUrl}
                title="Varu Shreya Office Location"
                className="block h-[300px] w-full border-0 sm:h-[380px] lg:h-[440px]"
                loading="lazy"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          </div>
        </section>
      )}
      <section
        id="contact-faqs"
        className="border-t border-[#e9edf1] bg-white py-12 md:py-16"
        aria-labelledby="faq-title"
      >
        <div className="mx-auto max-w-[1080px] px-5 sm:px-7">
          {/* HEADING */}
          <div className="mb-9 text-center">
            <div className="mb-3 flex items-center justify-center gap-3">
              <span className="h-px w-7 bg-[#c39339]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b98534]">
                HELP & SUPPORT
              </span>
              <span className="h-px w-7 bg-[#c39339]" />
            </div>

            <h2
              id="faq-title"
              className="font-display text-[25px] font-bold leading-[1.25] text-[#102941] sm:text-[28px] lg:text-[30px]"
            >
              Frequently Asked <span className="text-[#bb8935]">Questions</span>
            </h2>

            <p className="mx-auto mt-3 max-w-[530px] text-[13px] leading-6 text-[#64758a]">
              Everything you need to know before planning your journey.
            </p>
          </div>

          {/* CLEAN FAQ LIST */}
          <div className="mx-auto max-w-[900px] border-t border-[#dde4eb]">
            {faqLoading && (
              <p
                role="status"
                className="py-5 text-center text-sm text-slate-500"
              >
                Loading FAQs...
              </p>
            )}
            {faqError && (
              <p
                role="status"
                className="py-5 text-center text-sm text-slate-500"
              >
                Unable to load FAQs. Please try again later.
              </p>
            )}
            {!faqLoading && !faqError && faqs.length === 0 && (
              <p className="py-5 text-center text-sm text-slate-500">
                No FAQs available.
              </p>
            )}
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <div
                  key={faq.id ?? index}
                  className="border-b border-[#e3e9ee]"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`contact-faq-answer-${index}`}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="group flex w-full items-center justify-between gap-5 py-5 text-left"
                  >
                    <span
                      className={`text-[14px] font-semibold leading-6 transition-colors sm:text-[15px] ${
                        isOpen
                          ? "text-[#b98534]"
                          : "text-[#102941] group-hover:text-[#b98534]"
                      }`}
                    >
                      {faq.question}
                    </span>

                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isOpen
                          ? "bg-[#fff3de] text-[#b98534]"
                          : "bg-[#f5f7f9] text-[#102941]"
                      }`}
                    >
                      {isOpen ? (
                        <Minus size={17} strokeWidth={1.8} />
                      ) : (
                        <Plus size={17} strokeWidth={1.8} />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div
                      id={`contact-faq-answer-${index}`}
                      className="pb-6 pr-12"
                    >
                      <p className="max-w-[760px] whitespace-pre-line text-[13px] leading-[1.9] text-[#607187]">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
