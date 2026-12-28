"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const TEXT_FIELDS = [
  "site_name", "tagline", "email", "phone1", "phone2", "phone3", "phone4",
  "address", "address1", "address2", "map",
  "facebook_url", "instagram_url", "linkedin_url", "twitter_url",
  "youtube_url", "whatsapp_url",
  "description", "about_since", "about_us_heading", "about_us_sub_heading",
  "about_short", "video_link", "mission_heading", "mission_description",
  "vision_heading", "vision_description", "value_heading", "value_description",
  "meta_title", "meta_keywords", "meta_description",
  "about_meta_title", "about_meta_keywords", "about_meta_description",
  "blog_meta_title", "blog_meta_keywords", "blog_meta_description",
  "contact_meta_title", "contact_meta_keywords", "contact_meta_description",
  "copyright_text",
  "point1", "value1", "point2", "value2", "point3", "value3", "point4", "value4",
  "terms", "privacy", "cancellation_refund_policy",
] as const;

const IMAGE_FIELDS = [
  "logo", "footer_logo", "favicon", "about_image", "mission_image", "vision_image",
] as const;

type TextField = (typeof TEXT_FIELDS)[number];
type ImageField = (typeof IMAGE_FIELDS)[number];

export type WebsiteDetails = Record<TextField, string | null> &
  Record<`${ImageField}_url`, string | null>;

type WebsiteDetailsContextValue = {
  details: WebsiteDetails | null;
  loading: boolean;
  error: string | null;
};

const WebsiteDetailsContext = createContext<WebsiteDetailsContextValue | null>(
  null,
);

function normalizeDetails(raw: Record<string, unknown>): WebsiteDetails {
  const texts = Object.fromEntries(
    TEXT_FIELDS.map((field) => {
      const value = raw[field];
      return [
        field,
        typeof value === "string" || typeof value === "number"
          ? String(value).trim() || null
          : null,
      ];
    }),
  ) as Record<TextField, string | null>;

  const images = Object.fromEntries(
    IMAGE_FIELDS.map((field) => {
      const expectedPath = `/api/public/website-details/images/${field}`;
      return [
        `${field}_url`,
        raw[`${field}_url`] === expectedPath
          ? `${API_BASE}${expectedPath}`
          : null,
      ];
    }),
  ) as Record<`${ImageField}_url`, string | null>;

  return { ...texts, ...images };
}

export function WebsiteDetailsProvider({ children }: { children: ReactNode }) {
  const [details, setDetails] = useState<WebsiteDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetails() {
      try {
        const response = await fetch(
          `${API_BASE}/api/public/website-details`,
          { cache: "no-store", signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(`Unable to fetch website details (${response.status})`);
        }

        const data = await response.json();
        if (
          !data.success ||
          !data.details ||
          typeof data.details !== "object" ||
          Array.isArray(data.details)
        ) {
          throw new Error("Invalid website details response.");
        }

        if (!controller.signal.aborted) {
          setDetails(normalizeDetails(data.details));
          setError(null);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error("Website details fetch error:", err);
          setError("Unable to load website details.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadDetails();
    return () => controller.abort();
  }, []);

  return (
    <WebsiteDetailsContext.Provider value={{ details, loading, error }}>
      {children}
    </WebsiteDetailsContext.Provider>
  );
}

export function useWebsiteDetails(): WebsiteDetailsContextValue {
  const context = useContext(WebsiteDetailsContext);
  if (!context) {
    throw new Error(
      "useWebsiteDetails must be used inside WebsiteDetailsProvider.",
    );
  }
  return context;
}
