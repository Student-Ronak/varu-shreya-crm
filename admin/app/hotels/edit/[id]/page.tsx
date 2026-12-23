"use client";
import {Suspense} from "react";
import {useParams} from "next/navigation";
import HotelForm from "@/components/hotels/HotelForm";
function EditContent(){const params=useParams<{id:string}>();return <HotelForm id={params.id}/>}
export default function EditHotelPage(){return <Suspense fallback={<div className="p-6">Loading hotel...</div>}><EditContent/></Suspense>}
