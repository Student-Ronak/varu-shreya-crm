"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import PackageForm from "@/components/tour-packages/PackageForm";
function EditContent(){
  const params = useParams<{id:string}>();
  return <PackageForm id={params.id}/>;
}
export default function EditPackagePage(){
  return <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading package...</div>}><EditContent/></Suspense>;
}
