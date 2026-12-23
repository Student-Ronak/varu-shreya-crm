"use client";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import TaxiForm from "@/components/taxis/TaxiForm";
function Content(){const params=useParams<{id:string}>();return <TaxiForm mode="listing" id={params.id}/>}
export default function Page(){return <Suspense fallback={<div className="p-8">Loading...</div>}><Content/></Suspense>}
