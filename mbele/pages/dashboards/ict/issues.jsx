// app/dashboard/ict/tasks/page.jsx
'use client';
import '../../../app/globals.css'
import Link from 'next/link';
import { FaTachometerAlt, FaHeadset, FaFolderOpen } from 'react-icons/fa';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast, { Toaster } from 'react-hot-toast';

const MyTasksPage = () => {
  const [userName, setUserName] = useState('A');
  const [isClient, setIsClient] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [userId, setUserId] = useState(null);
  const [token, setToken] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // 🔍 Filters
  const [filters, setFilters] = useState({
    ticket: "",
    client: "",
    department: "",
    room: "",
    status: ""
  });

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
      setUserId(user.id); // Add this line to set userId
      setToken(token); // Add this line to set token
      return true;
    } catch (error) {
      console.error('Error checking authentication:', error);
      setIsAuthenticated(false);
      setIsLoading(false);
      router.replace('/auth/signin');
      return false;
    }
  };

  const fetchDashboardData = async (token) => {
    try {
      const ticketRes = await fetch('http://10.101.108.118/nyuma/public/api/issues/leta', {
        headers: { 
          Authorization: `Bearer ${token}`,
          Accept: 'application/json'
        }
      });

      if (ticketRes.status === 401) {
        setIsAuthenticated(false);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        toast.error('Session expired. Please log in again.');
        router.replace('/auth/signin');
        return;
      }

      if (!ticketRes.ok) {
        throw new Error('Failed to fetch tickets');
      }

      const ticketsData = await ticketRes.json();
      setTickets(ticketsData);
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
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

  // Only tickets assigned to this ICT staff
  const myTickets = tickets.filter((t) => t.assigned_to === userId);

  // Apply filters
  const filteredTickets = myTickets.filter((t) => {
    return (
      (filters.ticket === "" || t.id.toString().includes(filters.ticket)) &&
      (filters.client === "" || (t.user?.name || "").toLowerCase().includes(filters.client.toLowerCase())) &&
      (filters.department === "" || (t.user?.department || "").toLowerCase().includes(filters.department.toLowerCase())) &&
      (filters.room === "" || (t.room_number || "").toLowerCase().includes(filters.room.toLowerCase())) &&
      (filters.status === "" || t.status === filters.status)
    );
  });

  // Stats
  const assignedCount = myTickets.length;
  const resolvedCount = myTickets.filter((t) => t.status === 'closed').length;
  const pendingCount = myTickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length;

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
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="fixed top-0 left-0 h-screen w-64 bg-neutral-700/90 text-white flex flex-col">
        <div className="p-[20px] text-2xl bg-neutral-700 font-bold flex items-center space-x-2">
          <FaHeadset className="text-2xl text-indigo-400"/>
          <h1 className="text-[16px] font-bold">SDEP TECH SUPPORT</h1>
        </div>
        <nav className="flex-1 p-4">
          <ul className="space-y-4">
            <li>
              <Link href="/dashboards/ict/ictHome" className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
                {pendingCount > 0 && (
                  <div className='rounded-full h-[10px] w-[10px] bg-red-600/90 absolute top-2 right-16 '/>
                )}
                <FaTachometerAlt />
                <span>Dashboard</span>
              </Link>
            </li>
            <li>
              <Link href="/dashboards/ict/issues" className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded font-semibold">
                <FaFolderOpen className='text-yellow-400/90' />
                <span>My Tasks</span>
              </Link>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="ml-64 flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white shadow p-4 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">ICT Officer Dashboard</h2>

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

        {/* Table Section */}
        <main className="p-6 flex-1">
          <div className="bg-white rounded shadow overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                  <th className="px-6 py-3 text-left">Ticket</th>
                  <th className="px-6 py-3 text-left">Client</th>
                  <th className="px-6 py-3 text-left">Department</th>
                  <th className="px-6 py-3 text-left">Room</th>
                  <th className="px-6 py-3 text-left">Status</th>
                  <th className="px-6 py-3 text-center">Actions</th>
                </tr>

                {/* 🔍 Filter Row */}
                <tr className="bg-gray-100 text-xs">
                  <th className="px-6 py-2">
                    <input
                      type="text"
                      placeholder="Search ID"
                      className="w-full border rounded px-2 py-1"
                      value={filters.ticket}
                      onChange={(e) => setFilters({ ...filters, ticket: e.target.value })}
                    />
                  </th>
                  <th className="px-6 py-2">
                    <input
                      type="text"
                      placeholder="Search client"
                      className="w-full border rounded px-2 py-1"
                      value={filters.client}
                      onChange={(e) => setFilters({ ...filters, client: e.target.value })}
                    />
                  </th>
                  <th className="px-6 py-2">
                    <input
                      type="text"
                      placeholder="Department"
                      className="w-full border rounded px-2 py-1"
                      value={filters.department}
                      onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                    />
                  </th>
                  <th className="px-6 py-2">
                    <input
                      type="text"
                      placeholder="Room"
                      className="w-full border rounded px-2 py-1"
                      value={filters.room}
                      onChange={(e) => setFilters({ ...filters, room: e.target.value })}
                    />
                  </th>
                  <th className="px-6 py-2">
                    <select
                      className="w-full border rounded px-2 py-1"
                      value={filters.status}
                      onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    >
                      <option value="">All</option>
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="escalated">Escalated</option>
                      <option value="closed">Closed</option>
                    </select>
                  </th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-gray-200">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-gray-500 py-6">
                      <p className='italic'>No assigned tasks found.</p>
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((task) => (
                    <tr key={task.id} className="hover:bg-gray-50 transition text-xs">
                      <td className="px-6 py-3 font-medium text-gray-800">#{task.id}</td>
                      <td className="px-6 py-3">{task.user?.name}</td>
                      <td className="px-6 py-3">{task.user?.department}</td>
                      <td className="px-6 py-3">{task.room_number}</td>
                      <td className="px-6 py-3">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            task.status === "completed"
                              ? "bg-green-100 text-green-700"
                              : task.status === "escalated"
                              ? "bg-red-100 text-red-700"
                              : task.status === "in_progress"
                              ? "bg-yellow-100 text-yellow-700"
                              : task.status === "open"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {task.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-center">
                        <button
                          className="bg-blue-500 text-white px-3 py-1.5 rounded-md text-xs hover:bg-blue-600 transition"
                          onClick={() => setSelectedTicket(task)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </main>
      </div>

      {selectedTicket && (
  <div className="fixed inset-0 flex items-center justify-center bg-slate-700/70 bg-opacity-90 backdrop-blur-md z-50">
    <div className="bg-white rounded-lg shadow-lg w-96 p-6 animate-fadeIn">
      <h3 className="text-lg font-bold mb-4">Ticket #{selectedTicket.id}</h3>
      <div className="space-y-2 text-sm">
        <p><strong>Client:</strong> {selectedTicket.user?.name}</p>
        <p><strong>Department:</strong> {selectedTicket.user?.department || 'N/A'}</p>
        <p><strong>Room:</strong> {selectedTicket.room_number || 'N/A'}</p>
        <p><strong>Phone:</strong> {selectedTicket.phone_number || <span className="italic text-gray-400">NULL</span>}</p>
        <p><strong>Description:</strong> {selectedTicket.description}</p>
      </div>

      <div className="flex justify-center space-x-2 mt-6">
        <button
          className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400 cursor-pointer"
          onClick={() => setSelectedTicket(null)}
        >
          Close
        </button>
      </div>
    </div>
  </div>
)}

      {isClient && <Toaster position="top-center" />}
    </div>
  );
};

export default MyTasksPage;
