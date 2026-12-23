"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import BlogForm from "@/components/blogs/BlogForm";
function EditContent() {
  const params = useParams<{ id: string }>();
  return <BlogForm id={params.id}/>;
}
export default function EditBlogPage() {
  return <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading blog...</div>}><EditContent/></Suspense>;
}
