'use client';
import Link from 'next/link';
import { FaChartBar, FaTasks, FaHeadset, FaTachometerAlt, FaUser, FaFolderOpen } from 'react-icons/fa';
import '../../../app/globals.css';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import toast, { Toaster } from 'react-hot-toast';

const DashboardPage = () => {
  // State declarations
  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState(null);
  const [isClient, setIsClient] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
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
      setUserId(user.id);
      return true;
    } catch (error) {
      console.error('Error checking authentication:', error);
      setIsAuthenticated(false);
      setIsLoading(false);
      router.replace('/auth/signin');
      return false;
    }
  };

  // Fetch tickets function
  const fetchTickets = async (token) => {
    try {
      if (!token) {
        setIsAuthenticated(false);
        router.replace('/auth/signin');
        return;
      }

      // Get the user ID from localStorage
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const userId = user.id;

      const response = await fetch(`http://10.101.108.118/nyuma/public/api/issues/leta`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });

      if (response.status === 401) {
        setIsAuthenticated(false);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        toast.error('Session expired. Please log in again.');
        router.replace('/auth/signin');
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch tickets');
      }

      const data = await response.json();
      // Filter tickets to show only those created by the current user
      const userTickets = data.filter(ticket => ticket.user_id === userId);
      setTickets(userTickets);
    } catch (err) {
      console.error('Error fetching tickets:', err);
      toast.error('Failed to load tickets');
    }
  };

  // Initial auth check and data fetch
  useEffect(() => {
    setIsClient(true);
    
    const token = localStorage.getItem('auth_token');
    if (checkAuth()) {
      if (!sessionStorage.getItem('welcomeToastShown')) {
        toast.success(`Welcome back!`, { duration: 4000 });
        sessionStorage.setItem('welcomeToastShown', 'true');
      }
      fetchTickets(token);
    }
    setIsLoading(false);
  }, [router]);

  // Storage change listener for cross-tab authentication
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'auth_token' && !e.newValue) {
        setIsAuthenticated(false);
        toast.error('You have been logged out in another tab');
        router.replace('/auth/signin');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [router]);

  // Periodic authentication check
  useEffect(() => {
    if (!isAuthenticated) return;

    const authInterval = setInterval(() => {
      if (!checkAuth()) {
        toast.error('Session expired. Please log in again.');
      }
    }, 30000);

    return () => clearInterval(authInterval);
  }, [isAuthenticated]);

  // Logout handler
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

  // Loading screen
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

  // Authentication check screen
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

  // Main dashboard render
  return (
    <div className="flex min-h-screen bg-gray-100">
      {isClient && userName ? (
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
              <Link href="/dashboards/staff/staffHome" className="font-semibold flex items-center space-x-2 text-white hover:bg-blue-700 p-2 rounded">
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

      {/* Main content */}
      <div className="ml-64 flex-1 flex flex-col">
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


        <main className="p-6 flex-1">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center">
                <span className="mr-2">📋</span> Reported Issues
              </h3>
              <p className="text-3xl font-bold text-gray-800 mt-2">
                {tickets.length}
                </p>
              <p className="text-gray-600">Current reported issues</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center">
                <span className="mr-2">✅</span> Resolved Issues
              </h3>
              <p className="text-3xl font-bold text-gray-800 mt-2">
                {tickets.filter((t) => t.status === 'closed' || t.status === 'completed' ).length}
              </p>
              <p className="text-gray-600">Issues resolved.</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center">
                <span className="mr-2">⏳</span> Pending Issues
              </h3>
              <p className="text-3xl font-bold text-gray-800 mt-2">
                {tickets.filter((t) => t.status === 'open' ||  t.status === 'in_progress').length}
              </p>
              <p className="text-gray-600">Issues awaiting resolution</p>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
  <div className="p-6 flex justify-between items-center">
    <h3 className="text-lg font-semibold text-gray-800">
      Recently Reported Issues
    </h3>
    <Link
      href="/dashboards/staff/addIssue"
      className="cursor-pointer bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition"
    >
      Report New Issue
    </Link>
  </div>
  <div className="overflow-x-auto">
    <table className="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg">
      <thead className="bg-gray-50">
        <tr>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#Ticket</th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Officer Assigned</th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-gray-200">
        {tickets.length === 0 ? (
          <tr>
            <td colSpan="5" className="px-6 py-4 text-center text-gray-600">
              No issues reported by you.
            </td>
          </tr>
        ) : (
          tickets.slice(0, 5).map((issue, index) => (
            <tr key={issue.id} className="hover:bg-gray-50 transition">
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {index + 1}
              </td>
              {/* <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                {issue.ticket}
              </td> */}
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {issue.assigned_staff ? issue.assigned_staff.name : (
                  <span className="italic text-gray-400">Unassigned</span>
                )}
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span
                  className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    issue.status === "open"
                      ? "bg-green-100 text-green-800"
                      : issue.status === "in_progress"
                      ? "bg-yellow-100 text-yellow-800"
                      : issue.status === "resolved"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {issue.status}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm">
                <button 
                onClick={() => setSelectedTicket(issue)}
                className="cursor-pointer px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  View
                </button>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
</div>

      </main>
    </div>
    {/* Modal */}
{selectedTicket && (
  <div className="fixed inset-0 flex items-center justify-center bg-slate-700/70 bg-opacity-90 backdrop-blur-md z-50 transition-opacity">
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 transform transition-all scale-95">
      {/* Header */}
      <div className="flex justify-between items-center border-b pb-3 mb-4">
        <h3 className="text-xl font-bold text-gray-800 flex items-center space-x-2">
          🎟️ <span>Ticket #{selectedTicket.id}</span>
        </h3>
        <button 
          onClick={() => setSelectedTicket(null)} 
          className="text-gray-500 hover:text-red-500 transition cursor-pointer"
        >
          ✕
        </button>
      </div>

      {/* Ticket Details */}
      <div className="space-y-2 text-sm">
        <p><strong>👤 Client:</strong> {selectedTicket.name}</p>
        <p><strong>🏢 Department:</strong> {selectedTicket.department || 'N/A'}</p>
        <p><strong>🚪 Room No:</strong> {selectedTicket.room_number || 'N/A'}</p>
        <p><strong>📞 Telephone:</strong> {selectedTicket.phone_number || <span className="italic text-gray-400">NULL</span>}</p>
        <p><strong>📝 Description:</strong> {selectedTicket.description}</p>
         <p>
        <strong>👤 Officer Assigned:</strong>{" "}
        {selectedTicket.assigned_staff ? selectedTicket.assigned_staff.name : "Unassigned"}
        </p>
        <p><strong>⚡ Status:</strong> {selectedTicket.status}</p>
      </div>


      {/* Actions */}
      <div className="flex justify-center space-x-3 mt-6">
        <button
          className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition cursor-pointer"
          onClick={() => setSelectedTicket(null)}
        >
          Close
        </button>
      </div>
    </div>
  </div>
)}
      {isClient && <Toaster position="top-center" />}
  </>
      ) : (
        <></>
      ) 
    }
    </div>
  );
};

export default DashboardPage;
