import React from 'react'
import '../app/globals.css'
import { Bokor, Kalnia } from 'next/font/google'

const bokorr= Bokor({
    subsets: ["latin"],
    weight: "400",
});

const Kalniaa= Kalnia({
    subsets: ["latin"],
    weight: "400",
});

export default function font() {
  return (
    <div className='mx-auto text-center my-8'>
        <div className={`${bokorr.className}`}>font</div>
        <div className={`${Kalniaa.className}`}>font</div>
        <div className='font-kalnia5'>font</div>
    </div>
  )
}
