"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import BlogCategoryForm from "@/components/blog-categories/BlogCategoryForm";
function EditContent() {
  const { id } = useParams<{ id: string }>();
  return <BlogCategoryForm id={id} />;
}
export default function EditBlogCategoryPage() {
  return <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading blog category...</div>}><EditContent /></Suspense>;
}
