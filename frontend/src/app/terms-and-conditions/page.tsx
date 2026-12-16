import Link from "next/link";
import { ChevronRight, Home, FileText } from "lucide-react";

type LegalSection = {
  id: number;
  title: string;
  paragraphs: string[];
  bullets?: string[];
};

type TermsData = {
  companyName: string;
  website: string;
  effectiveDate: string;
  lastUpdated: string;
  sections: LegalSection[];
};

// Static content.
// Future: Replace with data from Node.js + MySQL API.
const termsData: TermsData = {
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
        "These Terms & Conditions describe the general conditions associated with using our website, submitting enquiries and requesting travel-related services.",
        "Varu Shreya provides assistance with travel services including cabs, hotels, pilgrimage tours, holiday packages, flights, trains and buses.",
        "Additional service-specific conditions may be communicated when a booking or quotation is arranged.",
      ],
    },
    {
      id: 2,
      title: "Use of Our Website",
      paragraphs: [
        "Visitors should use our website for lawful travel-related purposes and provide accurate information when submitting enquiries or booking requests.",
      ],
      bullets: [
        "Provide correct contact and travel information.",
        "Do not submit false or misleading booking requests.",
        "Do not interfere with website security or functionality.",
        "Do not misuse website content or services.",
      ],
    },
    {
      id: 3,
      title: "Travel Services",
      paragraphs: [
        "The website may provide information and enquiry facilities for different travel services.",
        "Services, availability, facilities and booking conditions may vary according to destination, travel dates and the relevant service provider.",
      ],
      bullets: [
        "Cab bookings and transportation.",
        "Hotel and accommodation arrangements.",
        "Tirth Yatra and pilgrimage packages.",
        "Domestic holiday packages.",
        "Flight, train and bus booking assistance.",
      ],
    },
    {
      id: 4,
      title: "Booking and Confirmation",
      paragraphs: [
        "Submitting an enquiry or booking request does not automatically mean that a reservation has been confirmed.",
        "Booking confirmation is subject to availability, applicable provider conditions, required information and payment arrangements.",
        "Customers should rely on the final written confirmation and booking documents issued for their journey.",
      ],
    },
    {
      id: 5,
      title: "Package Prices and Quotations",
      paragraphs: [
        "Prices displayed on the website may be indicative starting prices unless specifically identified as confirmed offers.",
        "The final quotation may depend on travel dates, number of travellers, accommodation category, transportation, availability and selected services.",
        "Customers should review the final quotation, including inclusions, exclusions and applicable charges, before confirming a booking.",
      ],
    },
    {
      id: 6,
      title: "Payment Terms",
      paragraphs: [
        "Payment requirements, advance amounts, due dates and accepted payment methods should be communicated at the time of booking.",
        "A booking may require an advance payment or full payment depending on the applicable travel service and provider conditions.",
        "Customers should use only officially communicated payment methods and retain their transaction records.",
      ],
    },
    {
      id: 7,
      title: "Cancellation and Refunds",
      paragraphs: [
        "Cancellation and refund eligibility may differ by package, service provider, fare type, travel date and the conditions accepted during booking.",
        "Applicable cancellation charges, non-refundable components and refund procedures should be communicated as part of the booking conditions.",
        "Any approved refund will be handled according to the relevant policy, payment method and applicable requirements.",
      ],
      bullets: [
        "Cancellation requests may require verification.",
        "Provider cancellation charges may apply.",
        "Certain bookings or services may be non-refundable.",
        "Refund timelines depend on the applicable payment and provider processes.",
      ],
    },
    {
      id: 8,
      title: "Changes to Travel Itineraries",
      paragraphs: [
        "Travel itineraries may need adjustments because of weather conditions, transport disruptions, local restrictions, operational requirements or other circumstances.",
        "When changes are necessary, the available alternatives and any relevant additional costs should be communicated to affected customers.",
      ],
    },
    {
      id: 9,
      title: "Customer Responsibilities",
      paragraphs: [
        "Customers are responsible for providing accurate traveller information and checking the requirements relevant to their chosen journey.",
      ],
      bullets: [
        "Carry valid identification and required travel documents.",
        "Arrive at the communicated boarding or reporting location on time.",
        "Follow reasonable safety instructions.",
        "Inform the travel team about important accessibility or assistance requirements.",
        "Review booking vouchers and travel information before departure.",
      ],
    },
    {
      id: 10,
      title: "Third-Party Service Providers",
      paragraphs: [
        "Some travel arrangements may involve independent hotels, transportation operators, airlines, rail or bus providers and other suppliers.",
        "The services and conditions offered by these providers may be subject to their own applicable rules.",
        "Varu Shreya's responsibilities and those of individual suppliers should be identified in the relevant booking terms.",
      ],
    },
    {
      id: 11,
      title: "Travel Safety and Unforeseen Events",
      paragraphs: [
        "Travel may be affected by weather, natural events, transportation disruptions, government restrictions and other circumstances outside the direct control of the travel organiser.",
        "Customers should follow official travel and safety advisories and consider their personal health, mobility and destination-specific requirements.",
        "Any changes, cancellations or remedies arising from such circumstances will be assessed according to the applicable booking conditions and law.",
      ],
    },
    {
      id: 12,
      title: "Website Information and Intellectual Property",
      paragraphs: [
        "Website content is intended to help visitors understand available travel services and destinations.",
        "Images may be illustrative. Actual accommodations, vehicles, travel experiences and facilities may differ from promotional photographs.",
        "Website text, branding and other protected content should not be copied or reused without the necessary authorisation.",
      ],
    },
    {
      id: 13,
      title: "Privacy and Personal Information",
      paragraphs: [
        "Information submitted through enquiries, accounts and travel bookings will be handled according to the applicable Privacy Policy and legal requirements.",
        "Please refer to our Privacy Policy for further information about personal data and privacy-related requests.",
      ],
    },
    {
      id: 14,
      title: "Limitation of Liability",
      paragraphs: [
        "The responsibilities and liabilities of Varu Shreya and any applicable service providers depend on the nature of the service, agreed booking conditions and applicable law.",
        "Nothing in these Terms is intended to exclude or restrict rights or remedies that cannot lawfully be excluded.",
      ],
    },
    {
      id: 15,
      title: "Changes to These Terms",
      paragraphs: [
        "These Terms & Conditions may be updated to reflect changes in services, business processes or applicable requirements.",
        "The effective date and last-updated date should be revised when updated terms are published.",
      ],
    },
    {
      id: 16,
      title: "Contact Us",
      paragraphs: [
        "For questions about these Terms & Conditions, travel services, enquiries or bookings, please contact Varu Shreya Tour & Travels using the official Contact Us page.",
      ],
    },
  ],
};

export default function TermsAndConditionsPage() {
  return (
    <main className="min-h-screen bg-[#f7f9fb]">
      {/* IMAGE BREADCRUMB */}
      <section
        className="relative flex min-h-[220px] items-center justify-center overflow-hidden bg-[#102941] text-white md:min-h-[260px]"
        aria-labelledby="terms-page-title"
      >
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
            <FileText size={13} />
            LEGAL INFORMATION
          </span>

          <h1
            id="terms-page-title"
            className="font-display mt-4 text-[27px] font-bold text-white sm:text-[33px]"
          >
            Terms & Conditions
          </h1>

          <p className="mt-2 text-[13px] text-white/85">
            Important information about our travel services and booking
            conditions.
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
              Terms & Conditions
            </span>
          </nav>
        </div>
      </section>

      {/* TERMS CONTENT */}
      <section className="py-10 md:py-14">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
          <article className="rounded-[15px] border border-[#e1e7ed] bg-white px-5 py-7 sm:px-9 sm:py-10 lg:px-12">
            {/* COMPANY INFORMATION */}
            <div className="border-b border-[#e8edf2] pb-7">
              <h2 className="text-[18px] font-bold text-[#102941]">
                {termsData.companyName}
              </h2>

              <p className="mt-3 text-[14px] text-[#52657a]">
                <strong className="text-[#102941]">Website:</strong>{" "}
                <a
                  href={termsData.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#b98534] hover:underline"
                >
                  {termsData.website}
                </a>
              </p>

              <p className="mt-2 text-[14px] text-[#52657a]">
                <strong className="text-[#102941]">Effective Date:</strong>{" "}
                {termsData.effectiveDate}
              </p>

              <p className="mt-2 text-[14px] text-[#52657a]">
                <strong className="text-[#102941]">Last Updated:</strong>{" "}
                {termsData.lastUpdated}
              </p>
            </div>

            {/* DYNAMIC SECTIONS */}
            <div className="space-y-9 pt-8">
              {termsData.sections.map((section) => (
                <section key={section.id} id={`terms-section-${section.id}`}>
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

            {/* BOTTOM LINKS */}
            <div className="mt-10 border-t border-[#e8edf2] pt-7">
              <p className="text-[14px] leading-7 text-[#53677d]">
                Have questions about our booking terms, cancellation conditions
                or travel services? Please contact our team for assistance.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg bg-[#102941] px-5 text-[12px] font-semibold text-white transition hover:bg-[#1c4565]"
                >
                  Contact Us
                  <ChevronRight size={15} />
                </Link>

                <Link
                  href="/privacy-policy"
                  className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg border border-[#dfe6ed] bg-white px-5 text-[12px] font-semibold text-[#102941] transition hover:border-[#cfa85c]"
                >
                  Privacy Policy
                  <ChevronRight size={15} />
                </Link>
              </div>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
