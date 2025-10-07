'use client';
import '../../../app/globals.css';
import Link from 'next/link';
import { FaTachometerAlt, FaTasks, FaCheckCircle, FaClock, FaHeadset, FaFolderOpen } from 'react-icons/fa';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast, { Toaster } from 'react-hot-toast';

export default function Profile() {
  return (
    <div>
        <aside className="fixed top-0 left-0 h-screen w-64 bg-neutral-700/90 text-white flex flex-col">
        <div className="p-[20px] text-2xl bg-neutral-700 font-bold flex items-center space-x-2">
          <FaHeadset className="text-2xl" />
          <h1 className="text-[16px]font-bold">SDEP TECH SUPPORT</h1>
        </div>
        <nav className="flex-1 p-4">
          <ul className="space-y-4">
            <li>
              <Link
                href="/dashboards/ict/ictHome"
                className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded font-semibold"
              >
                {/* {pendingCount > 0 && (
                  <div className='rounded-full h-[10px] w-[10px] bg-red-600/90 absolute top-2 right-16 '/>
                )} */}
                <FaTachometerAlt />
                <span>Dashboard</span>
              </Link>
            </li>
            <li>
              <Link
                href="/dashboards/ict/issues"
                className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded"
              >
                {/* {pendingCount > 0 && (
                  <div className='rounded-full h-[10px] w-[10px] bg-red-600/90 absolute top-2 right-16 '/>
                )} */}
                <FaFolderOpen className='text-yellow-400/90' />
                <span>My Tasks</span>
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
    </div>
  )
}
