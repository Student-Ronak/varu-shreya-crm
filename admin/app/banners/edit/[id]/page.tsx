'use client';
import {Suspense} from 'react';
import {useParams} from 'next/navigation';
import BannerForm from '@/components/banners/BannerForm';
function Edit(){const {id}=useParams<{id:string}>();return <BannerForm id={id}/>;}
export default function Page(){return <Suspense fallback={<p>Loading...</p>}><Edit/></Suspense>;}
