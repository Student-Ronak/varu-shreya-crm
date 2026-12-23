"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import AdminShell from "@/components/AdminShell";
import CategoryForm from "@/components/tour-categories/CategoryForm";

function EditCategoryContent() {
  const params = useParams<{ id: string }>();

  return (
    <AdminShell>
      <CategoryForm id={params.id} />
    </AdminShell>
  );
}

export default function EditTourCategoryPage() {
  return (
    <Suspense fallback={<div>Loading category...</div>}>
      <EditCategoryContent />
    </Suspense>
  );
}
