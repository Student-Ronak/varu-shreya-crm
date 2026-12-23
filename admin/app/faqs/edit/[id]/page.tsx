"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import FaqForm from "@/components/faqs/FaqForm";
function EditFaqContent() {
  const params = useParams<{ id: string }>();
  return <FaqForm id={params.id}/>;
}
export default function EditFaqPage() {
  return <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading FAQ...</div>}><EditFaqContent/></Suspense>;
}
