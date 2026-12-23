"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type Faq = { id: number; question: string; answer: string };

function Editor({ id }: { id?: string }) {
  const editing = Boolean(id);
  const { can } = useAuth();
  const allowed = can("faqs", editing ? "can_edit" : "can_add");
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing || !allowed) { setLoading(false); return; }
    let active = true;
    (async () => {
      try {
        const result = await api<{ success: boolean; faq: Faq; message?: string }>(`/api/faqs/${id}`);
        if (!result.success || !result.faq) throw new Error(result.message || "FAQ not found");
        if (active) { setQuestion(result.faq.question); setAnswer(result.faq.answer); }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Unable to load FAQ");
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [id, editing, allowed]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!allowed || saving) return;
    if (!question.trim() || !answer.trim()) { setError("Question and answer are required"); return; }
    setSaving(true);
    setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(
        editing ? `/api/faqs/${id}` : "/api/faqs",
        { method: editing ? "PUT" : "POST", body: JSON.stringify({ question: question.trim(), answer: answer.trim() }) }
      );
      if (!result.success) throw new Error(result.message || "Unable to save FAQ");
      router.replace("/faqs");
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save FAQ"); }
    finally { setSaving(false); }
  };

  return <div className="w-full min-w-0 space-y-4 pb-8">
    <div className="flex items-center gap-3">
      <Link href="/faqs" aria-label="Back to FAQs" className="rounded-lg border bg-white p-2"><ArrowLeft size={18}/></Link>
      <div><h1 className="text-2xl font-bold text-slate-900">{editing ? "Edit FAQ" : "Add FAQ"}</h1>
        <p className="text-sm text-slate-500">Manage frequently asked questions and answers.</p></div>
    </div>
    {!allowed ? <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">Access denied</div>
    : loading ? <div className="rounded-xl border bg-white p-8 text-slate-500"><Loader2 className="mr-2 inline animate-spin" size={17}/>Loading FAQ...</div>
    : <form onSubmit={submit} className="w-full space-y-5 rounded-xl border bg-white p-5 shadow-sm sm:p-6">
        {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
        <label className="block space-y-2 text-sm font-semibold text-slate-700">Question *
          <textarea required maxLength={2000} rows={3} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="e.g. How can I book a taxi?" className="w-full rounded-lg border border-slate-200 p-3 text-sm font-normal outline-none focus:border-blue-500"/>
        </label>
        <label className="block space-y-2 text-sm font-semibold text-slate-700">Answer *
          <textarea required rows={8} value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Enter the answer..." className="w-full rounded-lg border border-slate-200 p-3 text-sm font-normal outline-none focus:border-blue-500"/>
        </label>
        <div className="flex justify-end gap-2 border-t pt-4">
          <Link href="/faqs" className="rounded-lg border px-5 py-2 text-sm font-medium">Cancel</Link>
          <button disabled={saving} type="submit" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? <Loader2 className="animate-spin" size={16}/> : <Save size={16}/>}{editing ? "Update FAQ" : "Save FAQ"}
          </button>
        </div>
      </form>}
  </div>;
}
export default function FaqForm({ id }: { id?: string }) {
  return <AdminShell><Editor id={id}/></AdminShell>;
}
