'use client';
import Link from 'next/link';
import { FaChartBar, FaTasks, FaHeadset, FaUser, FaFolderOpen, FaTachometerAlt } from 'react-icons/fa';
import '../../../app/globals.css'
import { useState, useEffect } from 'react';
import {useRouter} from 'next/navigation';
import toast, { Toaster } from 'react-hot-toast';

export default function DashboardStaff() {
  const [userName, setUserName] = useState('');
  const [isClient, setIsClient] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phoneNumber: '',
    roomNumber: '',
    department: '',
    description: ''
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();

  // Authentication check function
  const checkAuth = () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const token = localStorage.getItem('auth_token');
      
      if (!user || !token || !user.name) {
        setIsAuthenticated(false);
        setIsLoading(false);
        router.replace('/auth/signin');
        return false;
      }
      
      setIsAuthenticated(true);
      setUserName(user.name.charAt(0).toUpperCase());
      return true;
    } catch (error) {
      console.error('Error checking authentication:', error);
      setIsAuthenticated(false);
      setIsLoading(false);
      router.replace('/auth/signin');
      return false;
    }
  };

  // Initial auth check and data fetch
  useEffect(() => {
    setIsClient(true);
    
    if (checkAuth()) {
      if (!sessionStorage.getItem('welcomeToastShown')) {
        toast.success(`Welcome back!`, { duration: 4000 });
        sessionStorage.setItem('welcomeToastShown', 'true');
      }
    }
    setIsLoading(false);
  }, [router]);

  // Listen for storage changes (logout in other tabs)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'auth_token' && e.newValue === null) {
        setIsAuthenticated(false);
        toast.error('You have been logged out');
        router.replace('/auth/signin');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [router]);

  // Periodic auth check
  useEffect(() => {
    if (!isAuthenticated) return;

    const authInterval = setInterval(() => {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        setIsAuthenticated(false);
        toast.error('Session expired. Please log in again.');
        router.replace('/auth/signin');
      }
    }, 30000);

    return () => clearInterval(authInterval);
  }, [isAuthenticated, router]);

  const handleChange = (e) => {
    setFormData({...formData, [e.target.name]: e.target.value});
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (!formData.phoneNumber || !formData.roomNumber || !formData.description) {
      toast.error('All fields are required');
      setIsLoading(false);
      return;
    }

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const payload = {
      name: formData.name || user.name, 
      department: formData.department || user.department,  // already auto-filled
      phoneNumber: formData.phoneNumber,
      roomNumber: formData.roomNumber,
      description: formData.description,
    };

    try {
      const res = await fetch('http://10.101.108.118/nyuma/public/api/issues/anza', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          const firstError = Object.values(data.errors)[0][0];
          toast.error(firstError);
        } else {
          toast.error(data.message || 'Submission failed');
        }
        setIsLoading(false);
        return;
      }

      toast.success('Issue reported successfully');
      setFormData({ 
        name: user.name, // keep auto-filled name after submit
        department: user.department || '', // keep auto-filled department after submit
        phoneNumber: '', 
        roomNumber: '', 
        description: '' 
      });
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong. Please try again.');
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        await fetch(`http://10.101.108.118/nyuma/public/api/logout`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        });
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('welcomeToastShown');
      setIsAuthenticated(false);
      toast.success("Logged out successfully");
      router.replace('/auth/signin');
    }
  };

  const fetchDashboardData = async (token) => {
    try {
      const ticketRes = await fetch('http://10.101.108.118/nyuma/public/api/issues/leta', {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Check for unauthorized response
      if (ticketRes.status === 401) {
        setIsAuthenticated(false);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        toast.error('Session expired. Please log in again.');
        router.replace('/auth/signin');
        return;
      }

      const ticketsData = await ticketRes.json();
      setTickets(ticketsData);

      // Similar checks for other API calls...
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    }
  };

  // Show loading screen
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show auth check failure
  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Please log in to access the dashboard</p>
          <button 
            onClick={() => router.replace('/auth/signin')}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      { isClient && userName ? (
        <>
      {/* Sidebar */}
      <aside className="fixed top-0 left-0 h-screen w-64 bg-neutral-700/90 text-white flex flex-col">
        <div className="p-[20px] text-2xl bg-neutral-700 font-bold flex items-center space-x-2">
          <FaHeadset className="text-2xl text-indigo-400"/>
          <h1 className="text-[16px] font-bold">SDEP TECH SUPPORT</h1>
        </div>
        <nav className="flex-1 p-4">
          <ul className="space-y-4">
            <li>
              <Link href="/dashboards/staff/staffHome" className="flex items-center space-x-2 text-white hover:bg-blue-700 p-2 rounded">
                <FaTachometerAlt />
                <span>Dashboard</span>
              </Link>
            </li>
            <li>
              <Link href="/dashboards/staff/reportedIssues" className="flex items-center space-x-2 text-white hover:bg-blue-700 p-2 rounded">
                <FaFolderOpen className="text-yellow-400/90" />
                <span>Reported issues</span>
              </Link>
            </li>
            <li>
              <Link href="/dashboards/staff/profile" className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
                <FaUser className='text-gray-900' />
                <span>Profile</span>
              </Link>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="ml-64 flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white shadow p-4 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">Staff Dashboard</h2>

          <div className="flex items-center space-x-3">

             {/* Logout button */}
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer hover:-translate-y-1"
            >
              🚪 Logout
            </button>
            {/* Username circle */}
            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white">{userName}</span>
            </div>
          </div>
        </header>

        {/* Stats Cards */}
        <div className='bg-white p-4'> 
          <h1 className='text-gray-900/90 font-semibold'>Add New Issue</h1>
          <form onSubmit={handleSubmit} className='rounded-xl'>
            {/* <div className='mt-4'>
              <label className='block text-base font-medium leading-6 text-gray-900'>Name</label>
              <input
                type='text'
                name='department'
                value={formData.department}
                readOnly // ✅ auto-filled and not editable
                className="px-2 cursor-not-allowed bg-gray-100 block w-[50%] rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm"
              />
            </div> */}

            <div className='mt-4'>
              <label className='block text-base font-medium leading-6 text-gray-900'>Phone or Extension number</label>
              <input
                type='text'
                name='phoneNumber'
                value={formData.phoneNumber}
                onChange={handleChange}
                className="px-2 cursor-pointer block w-[50%] rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm"
                required
              />
            </div>

            <div className='mt-4'>
              <label className='block text-base font-medium leading-6 text-gray-900'>Room number</label>
              <input
                type='text'
                name='roomNumber'
                value={formData.roomNumber}
                onChange={handleChange}
                className="px-2 cursor-pointer block w-[50%] rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm"
                required
              />
            </div>

            <div className='mt-4'>
              <label className='block text-base font-medium leading-6 text-gray-900'>Description</label>
              <textarea
                type='text'
                name='description'
                value={formData.description}
                onChange={handleChange}
                className="px-2 cursor-pointer block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm"
                required
              />
            </div>

            <button
              type="submit"
              className="w-[200px] h-[40px] mt-4 cursor-pointer flex items-center justify-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              {isLoading ? "Submitting..." : "Submit"}
            </button>
          </form>
        </div>
      </div>
      <Toaster position="top-center" />
      </>
      ) : (<></>)
    
    }
    </div>
  );
};
