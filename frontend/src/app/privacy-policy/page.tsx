import Link from "next/link";
import { ChevronRight, Home, ShieldCheck } from "lucide-react";

type PolicySection = {
  id: number;
  title: string;
  paragraphs: string[];
  bullets?: string[];
};

type PrivacyPolicyData = {
  companyName: string;
  website: string;
  effectiveDate: string;
  lastUpdated: string;
  sections: PolicySection[];
};

// Static data for now.
// Later replace this object with data from Node.js API.
const privacyPolicy: PrivacyPolicyData = {
  companyName: "Varu Shreya Tour & Travels",
  website: "https://varushreya.com",
  effectiveDate: "To be confirmed",
  lastUpdated: "To be confirmed",

  sections: [
    {
      id: 1,
      title: "Introduction",
      paragraphs: [
        "Welcome to Varu Shreya Tour & Travels.",
        "Varu Shreya provides travel-related services including cabs, hotels, pilgrimage tours, holiday packages and travel assistance.",
        "This Privacy Policy explains how personal information may be collected, used, shared and protected when you use our website or enquire about our services.",
      ],
    },
    {
      id: 2,
      title: "Information We Collect",
      paragraphs: [
        "Depending on the services you use, we may collect the following information:",
      ],
      bullets: [
        "Full name, mobile number and email address.",
        "Travel destinations, dates and preferences.",
        "Traveller and booking details.",
        "Information submitted through enquiry forms.",
        "Website usage and technical information.",
      ],
    },
    {
      id: 3,
      title: "How We Use Your Information",
      paragraphs: [
        "Personal information may be processed for the following purposes:",
      ],
      bullets: [
        "Responding to travel enquiries.",
        "Preparing quotations and travel itineraries.",
        "Managing bookings and reservations.",
        "Providing customer support.",
        "Sending booking-related communications.",
        "Maintaining and improving our services.",
      ],
    },
    {
      id: 4,
      title: "Booking and Payment Information",
      paragraphs: [
        "When a customer requests or confirms a travel booking, additional details may be required to arrange the requested services.",
        "Payment processing and the handling of transaction information will depend on the payment methods and providers used by Varu Shreya.",
      ],
    },
    {
      id: 5,
      title: "Sharing of Information",
      paragraphs: [
        "Information may be shared with relevant travel service providers when necessary to arrange or support a requested journey.",
      ],
      bullets: [
        "Hotels and accommodation providers.",
        "Cab and transportation providers.",
        "Tour operators and travel suppliers.",
        "Payment and technology service providers.",
      ],
    },
    {
      id: 6,
      title: "Cookies and Website Technologies",
      paragraphs: [
        "Our website may use cookies or similar technologies to support website functionality, understand usage patterns and improve the browsing experience.",
      ],
    },
    {
      id: 7,
      title: "Data Security",
      paragraphs: [
        "We aim to apply appropriate technical and organisational safeguards to protect personal information against unauthorised access, disclosure, alteration or loss.",
        "No internet-based service can guarantee absolute security.",
      ],
    },
    {
      id: 8,
      title: "Data Retention",
      paragraphs: [
        "Personal information should be retained only for periods appropriate to the relevant service, operational requirements and applicable legal obligations.",
      ],
    },
    {
      id: 9,
      title: "Your Privacy Rights",
      paragraphs: [
        "Depending on applicable law, individuals may have rights concerning access, correction, updating, erasure or other processing of their personal information.",
        "Privacy-related requests can be submitted through our Contact Us page.",
      ],
    },
    {
      id: 10,
      title: "Changes to This Privacy Policy",
      paragraphs: [
        "This Privacy Policy may be updated to reflect changes in our services, business practices or applicable requirements.",
        "When updated, the revised effective or last-updated date should be displayed on this page.",
      ],
    },
    {
      id: 11,
      title: "Contact Us",
      paragraphs: [
        "For questions regarding this Privacy Policy or the handling of personal information, please contact Varu Shreya Tour & Travels through the official Contact Us page.",
      ],
    },
  ],
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#f7f9fb]">
      {/* IMAGE BREADCRUMB */}
      <section className="relative flex min-h-[220px] items-center justify-center overflow-hidden bg-[#102941] text-white md:min-h-[260px]">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1800&q=85"
            alt="Travel destination in India"
            className="h-full w-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-[#071b31]/70" />
        </div>

        <div className="relative z-10 px-5 py-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#efbd59]/60 bg-white/10 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#f3cc7b]">
            <ShieldCheck size={13} />
            PRIVACY & DATA PROTECTION
          </span>

          <h1 className="font-display mt-4 text-[27px] font-bold text-white sm:text-[33px]">
            Privacy Policy
          </h1>

          <p className="mt-2 text-[13px] text-white/85">
            Learn how we handle information related to our services.
          </p>

          <nav
            aria-label="Breadcrumb"
            className="mt-5 flex items-center justify-center gap-2 text-[12px]"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-white/80 hover:text-[#f5c76a]"
            >
              <Home size={13} />
              Home
            </Link>

            <ChevronRight size={13} className="text-white/60" />

            <span aria-current="page" className="font-semibold text-white">
              Privacy Policy
            </span>
          </nav>
        </div>
      </section>

      {/* POLICY CONTENT */}
      <section className="py-10 md:py-14">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
          <article className="rounded-[15px] border border-[#e1e7ed] bg-white px-5 py-7 sm:px-9 sm:py-10 lg:px-12">
            {/* COMPANY INFORMATION */}
            <div className="border-b border-[#e8edf2] pb-7">
              <h2 className="text-[18px] font-bold text-[#102941]">
                {privacyPolicy.companyName}
              </h2>

              <p className="mt-3 text-[14px] text-[#52657a]">
                <strong className="text-[#102941]">Website:</strong>{" "}
                <a
                  href={privacyPolicy.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#b98534] hover:underline"
                >
                  {privacyPolicy.website}
                </a>
              </p>

              <p className="mt-2 text-[14px] text-[#52657a]">
                <strong className="text-[#102941]">Effective Date:</strong>{" "}
                {privacyPolicy.effectiveDate}
              </p>

              <p className="mt-2 text-[14px] text-[#52657a]">
                <strong className="text-[#102941]">Last Updated:</strong>{" "}
                {privacyPolicy.lastUpdated}
              </p>
            </div>

            {/* DYNAMIC POLICY SECTIONS */}
            <div className="space-y-9 pt-8">
              {privacyPolicy.sections.map((section) => (
                <section key={section.id}>
                  <h2 className="mb-4 text-[20px] font-bold leading-7 text-[#102941] sm:text-[22px]">
                    {section.id}. {section.title}
                  </h2>

                  <div className="space-y-4">
                    {section.paragraphs.map((paragraph, index) => (
                      <p
                        key={index}
                        className="text-[14px] leading-[1.9] text-[#53677d]"
                      >
                        {paragraph}
                      </p>
                    ))}

                    {section.bullets && (
                      <ul className="list-disc space-y-2 pl-6">
                        {section.bullets.map((bullet, index) => (
                          <li
                            key={index}
                            className="text-[14px] leading-7 text-[#53677d]"
                          >
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              ))}
            </div>

            {/* BOTTOM CONTACT */}
            <div className="mt-10 border-t border-[#e8edf2] pt-7">
              <p className="text-[14px] leading-7 text-[#53677d]">
                For additional information or privacy-related questions, please
                contact our team.
              </p>

              <Link
                href="/contact"
                className="mt-4 inline-flex h-[42px] items-center justify-center rounded-lg bg-[#102941] px-5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1c4565]"
              >
                Contact Us
                <ChevronRight size={15} className="ml-2" />
              </Link>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
