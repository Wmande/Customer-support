'use client';
import '../../../app/globals.css';
import Link from 'next/link';
import { FaTachometerAlt, FaHeadset, FaFolderOpen, FaUser } from 'react-icons/fa';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast, { Toaster } from 'react-hot-toast';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [userName, setUserName] = useState(''); // Add this line
  const [userInitial, setUserInitial] = useState('');
  const [isClient, setIsClient] = useState(false);
  const [formData, setFormData] = useState({
    extension_number: '',
  });
  const [loading, setLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [tickets, setTickets] = useState([]);
  const router = useRouter();

  // Load logged-in user from localStorage
  useEffect(() => {
    setIsClient(true);
    try {
      const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
      const token = localStorage.getItem('auth_token');

      if (!storedUser || !token) {
        setIsAuthenticated(false);
        router.replace('/auth/signin');
        return;
      }

      setIsAuthenticated(true);
      setUser(storedUser);
      setUserName(storedUser.name);
      setUserInitial(storedUser.name ? storedUser.name.charAt(0).toUpperCase() : '');
      setFormData({
        extension_number: storedUser.extension_number || '',
      });
      
      // Show welcome message
      if (!sessionStorage.getItem('welcomeToastShown')) {
        toast.success(`Welcome back, ${storedUser.name}!`, { duration: 4000 });
        sessionStorage.setItem('welcomeToastShown', 'true');
      }

      // Fetch dashboard data
      fetchDashboardData(token);
      setIsLoading(false);
    } catch (error) {
      console.error('Error parsing localStorage user:', error);
      setIsAuthenticated(false);
      router.replace('/auth/signin');
    }
  }, [router]);

  // Authentication check function
  const checkAuth = () => {
    try {
      const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
      const token = localStorage.getItem('auth_token');
      
      if (!storedUser || !token) {
        setIsAuthenticated(false);
        setIsLoading(false);
        return false;
      }
      
      setIsAuthenticated(true);
      setUser(storedUser);
      setUserName(storedUser.name);
      setUserInitial(storedUser.name ? storedUser.name.charAt(0).toUpperCase() : '');
      return true;
    } catch (error) {
      console.error('Error checking authentication:', error);
      setIsAuthenticated(false);
      setIsLoading(false);
      return false;
    }
  };

  // Fetch dashboard data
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

  // Initial auth check and data fetch
  useEffect(() => {
    setIsClient(true);
    
    if (checkAuth()) {
      const token = localStorage.getItem('auth_token');
      if (!sessionStorage.getItem('welcomeToastShown')) {
        toast.success(`Welcome back!`, { duration: 4000 });
        sessionStorage.setItem('welcomeToastShown', 'true');
      }
      fetchDashboardData(token);
    }
    setIsLoading(false);
  }, [router]);

  // Storage change listener
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'auth_token' && !e.newValue) {
        setIsAuthenticated(false);
        router.replace('/auth/signin');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [router]);

  // Periodic check
  useEffect(() => {
    if (!isAuthenticated) return;

    const authInterval = setInterval(checkAuth, 30000);
    return () => clearInterval(authInterval);
  }, [isAuthenticated]);

  // Handle input change
  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Save updated profile
  const handleSave = async () => {
    if (!user) {
      toast.error('No user found.');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) throw new Error('Not authenticated');

      const res = await fetch(
        `http://10.101.108.118/nyuma/public/api/profile/update`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            extension_number: formData.extension_number,
          }),
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to update profile');
      }

      const updatedUser = await res.json();

      // update localStorage and state
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      setUserInitial(updatedUser.name ? updatedUser.name.charAt(0).toUpperCase() : '');

      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally {
      setLoading(false);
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
    <div className="flex">
      { isClient ? (
        <>
      {/* Sidebar */}
      <aside className="fixed top-0 left-0 h-screen w-64 bg-neutral-700/90 text-white flex flex-col">
        <div className="p-[20px] text-2xl bg-neutral-700 font-bold flex items-center space-x-2">
          <FaHeadset className="text-2xl text-indigo-400" />
          <h1 className="text-[16px] font-bold">SDEP TECH SUPPORT</h1>
        </div>
        <nav className="flex-1 p-4">
          <ul className="space-y-4">
            <li>
              <Link href="/dashboards/staff/staffHome" className="flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
                <FaTachometerAlt />
                <span>Dashboard</span>
              </Link>
            </li>
            <li>
              <Link href="/dashboards/staff/reportedIssues" className="flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
                <FaFolderOpen className="text-yellow-400/90" />
                <span>Reported issues</span>
              </Link>
            </li>
            <li>
              <Link href="/dashboards/staff/profile" className="font-semibold relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
                <FaUser className="text-gray-900" />
                <span>Profile</span>
              </Link>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 ml-64">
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

            {/* Username circle (initial) */}
            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white">{userInitial}</span>
            </div>
          </div>
        </header>

        {/* Profile Edit Section */}
        <main className="p-6 bg-gray-50">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-800 mb-8">My Profile</h2>
            
            {/* Stats Card with updated styling */}
            <div className="bg-white p-8 rounded-xl shadow-sm mb-8 border border-gray-100">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-blue-50 rounded-full">
                  <span className="text-2xl">📋</span>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-800">Reported Issues</h3>
                  <div className="flex items-baseline space-x-2">
                    <p className="text-4xl font-bold text-blue-600">{tickets.length}</p>
                    <p className="text-gray-500">total issues</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Profile Information Card with updated styling */}
            {user ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-8">
                  <div className="flex items-center space-x-4 mb-6">
                    {/* Profile Avatar */}
                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-2xl font-bold text-white">{userInitial}</span>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-gray-800">{user.name}</h3>
                      <p className="text-gray-500">{user.email}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Role */}
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-500">Role</label>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <span className="text-gray-800 capitalize">
                          {user.role?.replace('_', ' ') || 'Not specified'}
                        </span>
                      </div>
                    </div>

                    {/* Department */}
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-500">Department</label>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <span className="text-gray-800">
                          {user.department || 'Not specified'}
                        </span>
                      </div>
                    </div>

                    {/* Designation */}
                    <div className="space-y-2 md:col-span-2">
                      <label className="block text-sm font-medium text-gray-500">Designation</label>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <span className="text-gray-800">
                          {user.designation || 'Not specified'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm p-8 border border-gray-100">
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <p className="ml-3 text-gray-600">Loading profile...</p>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <Toaster />
      </> 
      ) : (
        <></>
      )
      }
    </div>
  );
}
