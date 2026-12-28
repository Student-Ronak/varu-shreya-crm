"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  Building2,
  Globe2,
  ImagePlus,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Share2,
  ShieldCheck,
  FileCheck2,
  ReceiptText,
} from "lucide-react";
import LegalRichTextEditor from "@/components/LegalRichTextEditor";

type Details = Record<string, string | number | null>;
type Field = {
  key: string;
  label: string;
  multi?: boolean;
  placeholder?: string;
};
type Group = { title: string; description: string; fields: Field[] };

const groups: Group[] = [
  {
    title: "General Information",
    description: "Website name, identity and description",
    fields: [
      { key: "site_name", label: "Website Name" },
      { key: "tagline", label: "Tagline" },
      { key: "description", label: "Website Description", multi: true },
      { key: "about_since", label: "Established Since" },
      { key: "copyright_text", label: "Copyright Text" },
    ],
  },
  {
    title: "Contact & Location",
    description: "Contact details displayed on the public website",
    fields: [
      { key: "email", label: "Email Address" },
      { key: "phone1", label: "Primary Phone" },
      { key: "phone2", label: "Alternate Phone" },
      { key: "phone3", label: "Customised and retail tour packages" },
      { key: "phone4", label: "Complaints" },
      { key: "whatsapp_url", label: "WhatsApp URL" },
      { key: "address", label: "Main Address", multi: true },
      { key: "address1", label: "Address Line 1" },
      { key: "address2", label: "Address Line 2" },
      { key: "map", label: "Google Maps Link / Embed", multi: true },
    ],
  },
  {
    title: "Social Media",
    description: "Official social media profile links",
    fields: [
      { key: "facebook_url", label: "Facebook" },
      { key: "instagram_url", label: "Instagram" },
      { key: "linkedin_url", label: "LinkedIn" },
      { key: "twitter_url", label: "X / Twitter" },
      { key: "youtube_url", label: "YouTube" },
    ],
  },
  {
    title: "About Us",
    description: "Introduction and highlights for your business",
    fields: [
      { key: "about_us_heading", label: "About Heading" },
      { key: "about_us_sub_heading", label: "About Subheading" },
      { key: "about_short", label: "Short About Text", multi: true },
      { key: "video_link", label: "Video Link" },
      { key: "point1", label: "Highlight 1" },
      { key: "value1", label: "Value 1" },
      { key: "point2", label: "Highlight 2" },
      { key: "value2", label: "Value 2" },
      { key: "point3", label: "Highlight 3" },
      { key: "value3", label: "Value 3" },
      { key: "point4", label: "Highlight 4" },
      { key: "value4", label: "Value 4" },
    ],
  },
  {
    title: "Mission, Vision & Values",
    description: "Information for About sections",
    fields: [
      { key: "mission_heading", label: "Mission Heading" },
      { key: "mission_description", label: "Mission Description", multi: true },
      { key: "vision_heading", label: "Vision Heading" },
      { key: "vision_description", label: "Vision Description", multi: true },
      { key: "value_heading", label: "Values Heading" },
      { key: "value_description", label: "Values Description", multi: true },
    ],
  },
  {
    title: "Home Page SEO",
    description: "Meta title, keywords and description",
    fields: [
      { key: "meta_title", label: "SEO Title" },
      { key: "meta_keywords", label: "SEO Keywords", multi: true },
      { key: "meta_description", label: "SEO Description", multi: true },
    ],
  },
  {
    title: "About Page SEO",
    description: "Metadata for About page",
    fields: [
      { key: "about_meta_title", label: "SEO Title" },
      { key: "about_meta_keywords", label: "SEO Keywords", multi: true },
      { key: "about_meta_description", label: "SEO Description", multi: true },
    ],
  },
  {
    title: "Blog Page SEO",
    description: "Metadata for Blog page",
    fields: [
      { key: "blog_meta_title", label: "SEO Title" },
      { key: "blog_meta_keywords", label: "SEO Keywords", multi: true },
      { key: "blog_meta_description", label: "SEO Description", multi: true },
    ],
  },
  {
    title: "Contact Page SEO",
    description: "Metadata for Contact page",
    fields: [
      { key: "contact_meta_title", label: "SEO Title" },
      { key: "contact_meta_keywords", label: "SEO Keywords", multi: true },
      {
        key: "contact_meta_description",
        label: "SEO Description",
        multi: true,
      },
    ],
  },
];
const legalTabs = [
  { key: "privacy", label: "Privacy Policy", icon: ShieldCheck },
  { key: "terms", label: "Terms & Conditions", icon: FileCheck2 },
  {
    key: "cancellation_refund_policy",
    label: "Cancellation & Refund",
    icon: ReceiptText,
  },
] as const;

const imageFields = [
  { key: "logo", label: "Header Logo", hint: "Transparent PNG recommended" },
  { key: "footer_logo", label: "Footer Logo", hint: "Logo for website footer" },
  { key: "favicon", label: "Favicon", hint: "Square icon" },
  { key: "about_image", label: "About Image", hint: "About page hero image" },
  { key: "mission_image", label: "Mission Image", hint: "Mission section" },
  { key: "vision_image", label: "Vision Image", hint: "Vision section" },
];
const inputClass =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-normal text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const API_BASE =
  process.env.NODE_ENV === "production"
    ? "/backend-api"
    : process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function WebsiteDetailsContent() {
  const { can } = useAuth();
  const canView = can("settings", "can_view");
  const canEdit = can("settings", "can_edit");
  const [details, setDetails] = useState<Details>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [activeSection, setActiveSection] = useState("Brand Images");
  const [legalTab, setLegalTab] =
    useState<(typeof legalTabs)[number]["key"]>("privacy");

  const loadDetails = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await api<{ success: boolean; details: Details }>(
        "/api/website-details",
      );
      if (!response.success) throw new Error("Unable to load website details.");
      setDetails(response.details || {});
      setFiles({});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load details.");
    } finally {
      setLoading(false);
    }
  }, [canView]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);
  useEffect(() => {
    const fieldsToFetch = imageFields.filter(
      (f) => details[`${f.key}_url`] && !files[f.key],
    );
    let alive = true;
    const controller = new AbortController();
    const created: string[] = [];
    void Promise.all(
      fieldsToFetch.map(async ({ key }) => {
        try {
          const response = await fetch(
            `${API_BASE}/api/website-details/images/${key}`,
            {
              credentials: "include",
              cache: "no-store",
              signal: controller.signal,
            },
          );
          if (!response.ok) return;
          const blob = await response.blob();
          if (!blob.type.startsWith("image/")) return;
          const url = URL.createObjectURL(blob);
          created.push(url);
          if (alive) setPreviews((prev) => ({ ...prev, [key]: url }));
        } catch {
          /* Missing image remains a placeholder. */
        }
      }),
    );
    return () => {
      alive = false;
      controller.abort();
      for (const url of created) URL.revokeObjectURL(url);
    };
  }, [details, files]);

  function chooseImage(field: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError("Select a JPG, PNG or WEBP image up to 5 MB.");
      return;
    }
    setError("");
    setFiles((old) => ({ ...old, [field]: file }));
    const url = URL.createObjectURL(file);
    setPreviews((prev) => ({ ...prev, [field]: url }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit || saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const form = new FormData();
      for (const group of groups)
        for (const field of group.fields)
          form.append(field.key, String(details[field.key] ?? ""));
      for (const legal of legalTabs)
        form.append(legal.key, String(details[legal.key] ?? ""));
      for (const [key, file] of Object.entries(files)) form.append(key, file);
      const response = await api<{
        success: boolean;
        message?: string;
        details: Details;
      }>("/api/website-details", {
        method: "PUT",
        body: form,
      });
      if (!response.success)
        throw new Error(response.message || "Update failed.");
      setDetails(response.details);
      setFiles({});
      setMessage("Website details saved successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  }

  if (!canView)
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        You do not have permission to view website settings.
      </div>
    );

  return (
    <form
      onSubmit={save}
      className="mx-auto w-full max-w-[1450px] space-y-5 pb-12"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#102d4d] text-white">
            <Globe2 size={24} />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#ba915b]">
              VARU SHREYA · SETTINGS
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">
              Website Details
            </h1>
            <p className="mt-1 text-sm font-normal text-slate-500">
              Manage website identity, contact information, images and SEO.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadDetails()}
            disabled={loading || saving}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700"
          >
            <RefreshCw size={16} /> Reload
          </button>
          {canEdit && (
            <button
              type="submit"
              disabled={loading || saving}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#102d4d] px-5 text-sm font-medium text-white disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}{" "}
              Save Changes
            </button>
          )}
        </div>
      </header>
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          {message}
        </p>
      )}
      {loading ? (
        <div className="flex items-center gap-2 rounded-xl bg-white p-8 text-sm text-slate-500">
          <Loader2 size={19} className="animate-spin" /> Loading website
          details…
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[190px_minmax(0,1fr)] xl:grid-cols-[205px_minmax(0,1fr)]">
          <nav
            aria-label="Website settings sections"
            className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2.5 lg:sticky lg:top-5 lg:max-h-[calc(100vh-125px)] lg:flex-col lg:overflow-y-auto"
          >
            {["Brand Images", ...groups.map((g) => g.title), "Legal Pages"].map(
              (section) => (
                <button
                  key={section}
                  type="button"
                  onClick={() => {
                    setActiveSection(section);
                    document
                      .getElementById(section.replace(/\W/g, "-"))
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={`shrink-0 rounded-lg px-3 py-2 text-left text-xs font-medium transition sm:text-[13px] ${activeSection === section ? "bg-[#102d4d] text-white" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  {section}
                </button>
              ),
            )}
          </nav>
          <div className="min-w-0 space-y-5">
            <section
              id="Brand-Images"
              className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
            >
              <div className="mb-5 flex items-start gap-3">
                <span className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
                  <ImagePlus size={21} />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Brand Images
                  </h2>
                  <p className="text-xs text-slate-500">
                    Optional JPG, PNG or WEBP · Up to 5 MB each
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {imageFields.map((field) => (
                  <div
                    key={field.key}
                    className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-[#b9c9dc] hover:shadow-sm"
                  >
                    <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-200 bg-white">
                      {previews[field.key] ? ( // eslint-disable-next-line @next/next/no-img-element
                        <img
                          alt={field.label}
                          src={previews[field.key]}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <ImagePlus size={30} className="text-slate-300" />
                      )}
                    </div>
                    <h3 className="mt-3 text-sm font-medium text-slate-800">
                      {field.label}
                    </h3>
                    <p className="mb-3 text-xs text-slate-500">{field.hint}</p>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={!canEdit}
                      onChange={(e) => chooseImage(field.key, e)}
                      className="block w-full min-w-0 text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-medium file:text-blue-700"
                    />
                  </div>
                ))}
              </div>
            </section>
            {groups.map((group, i) => (
              <section
                key={group.title}
                id={group.title.replace(/\W/g, "-")}
                className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
              >
                <div className="mb-5 flex items-start gap-3">
                  <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                    {i < 2 ? (
                      <Building2 size={20} />
                    ) : i < 5 ? (
                      <Share2 size={20} />
                    ) : (
                      <Search size={20} />
                    )}
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {group.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {group.description}
                    </p>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {group.fields.map((field) => (
                    <label
                      key={field.key}
                      className={`block min-w-0 ${field.multi ? "md:col-span-2" : ""}`}
                    >
                      <span className="mb-1.5 block text-xs font-medium text-slate-600">
                        {field.label}
                      </span>
                      {field.multi ? (
                        <textarea
                          rows={
                            field.key === "terms" || field.key === "privacy"
                              ? 7
                              : 3
                          }
                          disabled={!canEdit}
                          value={String(details[field.key] ?? "")}
                          onChange={(e) =>
                            setDetails((d) => ({
                              ...d,
                              [field.key]: e.target.value,
                            }))
                          }
                          className={`${inputClass} resize-y`}
                        />
                      ) : (
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={String(details[field.key] ?? "")}
                          onChange={(e) =>
                            setDetails((d) => ({
                              ...d,
                              [field.key]: e.target.value,
                            }))
                          }
                          placeholder={field.placeholder || field.label}
                          className={inputClass}
                        />
                      )}
                    </label>
                  ))}
                </div>
              </section>
            ))}
            <section
              id="Legal-Pages"
              className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
            >
              <div className="mb-5 flex items-start gap-3">
                <span className="rounded-xl bg-[#f7eddd] p-2.5 text-[#9e7136]">
                  <ShieldCheck size={21} />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Legal Pages
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Write and format website policies with the rich text editor.
                  </p>
                </div>
              </div>
              <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-100 pb-4">
                {legalTabs.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLegalTab(key)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${legalTab === key ? "border-[#143b60] bg-[#143b60] text-white shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    {legalTabs.find((t) => t.key === legalTab)?.label}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Content will be stored in tbl_website_details.
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                  HTML editor
                </span>
              </div>
              <LegalRichTextEditor
                key={legalTab}
                value={String(details[legalTab] ?? "")}
                disabled={!canEdit}
                onChange={(html) =>
                  setDetails((current) => ({ ...current, [legalTab]: html }))
                }
              />
            </section>
            {canEdit && (
              <div className="flex justify-end rounded-2xl border border-slate-200 bg-white p-4">
                <button
                  disabled={saving}
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#102d4d] px-6 py-3 text-sm font-medium text-white disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}{" "}
                  Save Website Details
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
export default function WebsiteDetailsPage() {
  return (
    <AdminShell>
      <WebsiteDetailsContent />
    </AdminShell>
  );
}
