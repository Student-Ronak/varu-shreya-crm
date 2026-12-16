"use client";

import { useState, type FormEvent } from "react";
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

// Populate these with VERIFIED company information before publishing.
// NEXT_PUBLIC_* values are public in the browser; do not put secrets here.
const CONTACT = {
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "",
  address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS?.trim() || "",
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, ""),
};

const faqs = [
  {
    question: "How can I enquire about a travel package?",
    answer:
      "Choose a package and send us your preferred date, departure city and traveller count. Our team can then discuss available options and quotation details.",
  },
  {
    question: "Can I request a customised itinerary?",
    answer:
      "Yes, you can describe your destination, travel dates, group size and preferences in the enquiry form. Custom arrangements are subject to availability and confirmation.",
  },
  {
    question: "Are package prices final?",
    answer:
      "Displayed starting prices are indicative unless stated otherwise. Final inclusions, availability and quotation should be confirmed before booking.",
  },
  {
    question: "How do booking confirmation and payment work?",
    answer:
      "Our team will explain the applicable booking process, payment details and confirmation conditions for your selected service before you proceed.",
  },
  {
    question: "Can I change or cancel my trip?",
    answer:
      "Changes and cancellations depend on the package and service provider's terms. Contact the team with your booking reference to review the available options and any charges.",
  },
];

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

export default function ContactPage() {
  const [form, setForm] = useState<FormValues>(initialForm);
  const [notice, setNotice] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  function update(field: keyof FormValues, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setNotice("");
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
    const message = [
      "Hello Varu Shreya, I would like to enquire about travel.",
      `Name: ${form.name.trim()}`,
      `Mobile: +91 ${form.mobile}`,
      `Email: ${form.email.trim() || "Not provided"}`,
      `Service: ${form.service}`,
      `Travel Date: ${form.travelDate || "Flexible / Not decided"}`,
      `Travellers: ${form.travellers || "Not decided"}`,
      `Requirements: ${form.message.trim() || "Not provided"}`,
    ].join("\n");

    if (CONTACT.whatsapp) {
      window.open(
        `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(message)}`,
        "_blank",
        "noopener,noreferrer",
      );
      setNotice(
        "WhatsApp has been opened with your enquiry. Please press Send there to submit it.",
      );
    } else if (CONTACT.email) {
      window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent("Travel enquiry - Varu Shreya")}&body=${encodeURIComponent(message)}`;
      setNotice(
        "Your email app has been opened. Please send the drafted enquiry there.",
      );
    } else {
      setNotice(
        "Enquiry channel is not configured yet. Set NEXT_PUBLIC_WHATSAPP_NUMBER or NEXT_PUBLIC_CONTACT_EMAIL to enable sending.",
      );
    }
  }

  const plainPhone = CONTACT.phone.replace(/[^\d+]/g, "");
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
            <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#b98534]">
              GET IN TOUCH
            </p>
            <h2
              id="contact-content-title"
              className="font-display mt-2 text-[25px] font-bold text-[#102941] sm:text-[29px]"
            >
              Let's plan your{" "}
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
                  <div className="flex gap-3 py-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#fff2dd] text-[#b98534]">
                      <Phone size={19} />
                    </span>
                    <div>
                      <p className="text-[13px] font-bold text-[#102941]">
                        Call Us
                      </p>
                      {CONTACT.phone ? (
                        <a
                          href={`tel:${plainPhone}`}
                          className="mt-1 block break-all text-[13px] text-[#53677f] hover:text-[#b98534]"
                        >
                          {CONTACT.phone}
                        </a>
                      ) : (
                        <p className="mt-1 text-[12px] text-[#8392a2]">
                          Phone number will be updated
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-3 py-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#fff2dd] text-[#b98534]">
                      <Mail size={19} />
                    </span>
                    <div>
                      <p className="text-[13px] font-bold text-[#102941]">
                        Email Us
                      </p>
                      {CONTACT.email ? (
                        <a
                          href={`mailto:${CONTACT.email}`}
                          className="mt-1 block break-all text-[13px] text-[#53677f] hover:text-[#b98534]"
                        >
                          {CONTACT.email}
                        </a>
                      ) : (
                        <p className="mt-1 text-[12px] text-[#8392a2]">
                          Email address will be updated
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-3 py-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#fff2dd] text-[#b98534]">
                      <MapPin size={19} />
                    </span>
                    <div>
                      <p className="text-[13px] font-bold text-[#102941]">
                        Office Address
                      </p>
                      <p className="mt-1 text-[12px] leading-6 text-[#53677f]">
                        {CONTACT.address || "Office address will be updated"}
                      </p>
                    </div>
                  </div>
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
              {CONTACT.whatsapp && (
                <a
                  href={`https://wa.me/${CONTACT.whatsapp}`}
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
              <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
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
                      "Flights",
                      "Trains",
                      "Buses",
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
                    className="w-full resize-y rounded-[10px] border border-[#dfe6ec] bg-white px-3.5 py-3 text-[13px] text-[#102941] outline-none focus:border-[#c29342]"
                    placeholder="Destination, boarding city, hotel preferences or any questions..."
                    value={form.message}
                    onChange={(e) => update("message", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="flex h-[45px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#102941] px-5 text-[13px] font-semibold text-white hover:bg-[#1a4261]"
                  >
                    Send Enquiry <ArrowRight size={16} />
                  </button>
                  <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-[#8190a1]">
                    <ShieldCheck size={13} className="text-[#b98534]" /> Enquiry
                    opens WhatsApp or email; no data is stored on this demo
                    page.
                  </p>
                  {notice && (
                    <p
                      role="status"
                      className="mt-3 rounded-lg border border-[#eadcbf] bg-[#fff9ef] px-3 py-2 text-[12px] leading-5 text-[#8b652d]"
                    >
                      {notice}
                    </p>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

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
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <div key={faq.question} className="border-b border-[#e3e9ee]">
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
                      <p className="max-w-[760px] text-[13px] leading-[1.9] text-[#607187]">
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
