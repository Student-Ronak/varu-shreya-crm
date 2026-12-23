'use client';
import {Suspense} from 'react';
import {useParams} from 'next/navigation';
import TestimonialForm from '@/components/testimonials/TestimonialForm';
function Edit(){const {id}=useParams<{id:string}>();return <TestimonialForm id={id}/>;}
export default function Page(){return <Suspense fallback={<p>Loading...</p>}><Edit/></Suspense>;}
