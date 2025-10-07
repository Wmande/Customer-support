'use client';
import '../../../app/globals.css';
import Link from 'next/link';
import { 
  FaTachometerAlt, 
  FaTasks, 
  FaCheckCircle, 
  FaClock, 
  FaHeadset,
  FaTicketAlt,
  FaLevelUpAlt,
  FaUser
} from 'react-icons/fa';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast, { Toaster } from 'react-hot-toast';

const ICTDashboardPage = () => {
  const [userName, setUserName] = useState('SDEP');
  const [isClient, setIsClient] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false); // ✅ Add auth state
  const [tickets, setTickets] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isLoading, setIsLoading] = useState(true); // ✅ Add loading state

  const router = useRouter();

  const [filters, setFilters] = useState({
    ticket: "",
    client: "",
    room: "",
    phone: "",
    staff: "",
    status: ""
  });

  // Apply filters to tickets
  const filteredTickets = tickets.filter((t) => {
    return (
      (filters.ticket === "" || t.id.toString().includes(filters.ticket)) &&
      (filters.client === "" || t.name?.toLowerCase().includes(filters.client.toLowerCase())) &&
      (filters.room === "" || (t.room_number || "").toLowerCase().includes(filters.room.toLowerCase())) &&
      (filters.phone === "" || (t.phone_number || "").includes(filters.phone)) &&
      (filters.staff === "" || (t.assigned_staff?.name || "").toLowerCase().includes(filters.staff.toLowerCase())) &&
      (filters.status === "" || t.status === filters.status)
    );
  });

  // ✅ Enhanced authentication check function
  const checkAuth = () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const token = localStorage.getItem('auth_token');
      
      if (!user || !token || !user.name) {
        setIsAuthenticated(false);
        setIsLoading(false);
        router.replace('/auth/signin'); // Use replace to prevent back navigation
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

  useEffect(() => {
    setIsClient(true);
    
    // ✅ Check auth immediately on mount
    if (checkAuth()) {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const token = localStorage.getItem('auth_token');
      
      // Show welcome toast only once
      if (!sessionStorage.getItem('welcomeToastShown')) {
        toast.success(`Welcome back, ${user.name}!`, { duration: 4000 });
        sessionStorage.setItem('welcomeToastShown', 'true');
      }
      
      fetchDashboardData(token);
    }
    setIsLoading(false);
  }, [router]);

  // ✅ Add event listener for storage changes (logout in another tab)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'auth_token' && e.newValue === null) {
        // Token was removed (user logged out in another tab)
        setIsAuthenticated(false);
        toast.error('You have been logged out');
        router.replace('/auth/signin');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [router]);

  // ✅ Add periodic auth check (optional - for extra security)
  useEffect(() => {
    if (!isAuthenticated) return;

    const authInterval = setInterval(() => {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        setIsAuthenticated(false);
        toast.error('Session expired. Please log in again.');
        router.replace('/auth/signin');
      }
    }, 30000); // Check every 30 seconds

    return () => clearInterval(authInterval);
  }, [isAuthenticated, router]);

  // ✅ Add focus event listener to check auth when user returns to tab
  useEffect(() => {
    const handleFocus = () => {
      if (!checkAuth()) {
        toast.error('Session expired. Please log in again.');
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [router]);

  // Fetch tickets + staff
  const fetchDashboardData = async (token) => {
    try {
      const ticketRes = await fetch('http://10.101.108.118/nyuma/public/api/issues/leta', {
        headers: { Authorization: `Bearer ${token}` }
      });

      // ✅ Check if API returns 401 (unauthorized)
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

      const staffRes = await fetch('http://10.101.108.118/nyuma/public/api/users/ict-staff', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (staffRes.status === 401) {
        setIsAuthenticated(false);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        toast.error('Session expired. Please log in again.');
        router.replace('/auth/signin');
        return;
      }

      const staffData = await staffRes.json();
      setStaff(staffData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    }
  };

  // Stats
  const assignedCount = tickets.filter(t => t.assigned_to).length;
  const resolvedCount = tickets.filter(t => t.status === 'closed').length;
  const escalatedCount = tickets.filter(t => t.status === 'escalated').length;
  const completedCount = tickets.filter(t => t.status === 'completed').length;
  const pendingCount = tickets.filter(t => t.status === 'open' || t.status === 'in_progress').length;

  // Assign staff
  const handleAssignStaff = async () => {
    if (!selectedTicket) return;
    const token = localStorage.getItem('auth_token');
    
    // ✅ Check auth before API call
    if (!token) {
      setIsAuthenticated(false);
      toast.error('Please log in again');
      router.replace('/auth/signin');
      return;
    }

    try {
      const res = await fetch(`http://10.101.108.118/nyuma/public/api/issues/${selectedTicket.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: selectedTicket.status,
          assigned_to: selectedTicket.assigned_to
        })
      });

      if (res.status === 401) {
        setIsAuthenticated(false);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        toast.error('Session expired. Please log in again.');
        router.replace('/auth/signin');
        return;
      }

      if (res.ok) {
        toast.success('Ticket updated successfully!');
        setSelectedTicket(null);
        fetchDashboardData(token);
      } else {
        toast.error('Failed to update ticket');
      }
    } catch (err) {
      console.error(err);
      toast.error('Error updating ticket');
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
      // ✅ Clear all auth data
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('welcomeToastShown');
      setIsAuthenticated(false);
      toast.success("Logged out successfully");
      router.replace('/auth/signin'); // Use replace to prevent back navigation
    }
  };

  // ✅ Show loading screen while checking authentication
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

  // ✅ Don't render dashboard if not authenticated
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
              <Link href="/dashboards/admin/adminHome" className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded font-semibold">
                {pendingCount > 0 && (
                  <div className='rounded-full h-[10px] w-[10px] bg-red-600/90 absolute top-2 right-16 '/>
                )}
                <FaTachometerAlt />
                <span>Dashboard</span>
              </Link>
            </li>
            <li>
              <Link href="/dashboards/admin/issues" className="flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
                <FaTicketAlt className='text-yellow-400/90'/>
                <span>All Tickets</span>
              </Link>
            </li>
             <li>
              <Link href="/dashboards/admin/escalated" className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
              {escalatedCount > 0 && (
                  <div className='rounded-full h-[10px] w-[10px] bg-red-600/90 absolute top-2 right-16 '/>
                )}
                <FaLevelUpAlt className='text-red-600/90' />
                <span>Escalated</span>
              </Link>
            </li>
            <li>
              <Link href="/dashboards/admin/completed" className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
                {completedCount > 0 && (
                  <div className='rounded-full h-[10px] w-[10px] bg-red-600/90 absolute top-2 right-16 '/>
                )}
                <FaCheckCircle className='text-green-500' />
                <span>Completed</span>
              </Link>
            </li>
            <li>
              <Link href="/dashboards/admin/profiles" className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
                <FaUser className='text-gray-900' />
                <span>Profiles</span>
              </Link>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Main content */}
      <div className="ml-64 flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white shadow p-4 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">Admin Dashboard</h2>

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

        {/* Cards */}
        <main className="p-6 flex-1">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {/* Assigned Tasks */}
            <div className="bg-white p-6 rounded shadow">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-700">Assigned Tasks</h3>
                <FaTasks className="text-blue-600" />
              </div>
              <p className="text-3xl font-bold mt-2">{assignedCount}</p>
              <p className="text-gray-500">Current assigned issues</p>
            </div>

            {/* Resolved Tasks */}
            <div className="bg-white p-6 rounded shadow">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-700">Resolved Tasks</h3>
                <FaCheckCircle className="text-green-500" />
              </div>
              <p className="text-3xl font-bold mt-2">{resolvedCount}</p>
              <p className="text-gray-500">Issues resolved this month</p>
            </div>

            {/* Pending Tasks */}
            <div className="bg-white p-6 rounded shadow">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-700">Pending Tasks</h3>
                <FaClock className="text-yellow-500" />
              </div>
              <p className="text-3xl font-bold mt-2">{pendingCount}</p>
              <p className="text-gray-500">Issues awaiting resolution</p>
            </div>
          </div>

        {/* Tickets Table */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="p-4 border-indigo-400 text-gray-600">
          <h3 className="font-semibold text-lg">All Tickets</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-gray-700 bg-white rounded-lg overflow-hidden shadow-lg">
  {/* Table Head */}
  <thead className="bg-gray-700/90 text-white text-left text-xs uppercase font-semibold">
    <tr>
      <th className="px-6 py-3">Ticket</th>
      <th className="px-6 py-3">Client</th>
      <th className="px-6 py-3">Room No</th>
      <th className="px-6 py-3">Phone No</th>
      <th className="px-6 py-3">Assigned Staff</th>
      <th className="px-6 py-3 text-center">Status</th>
      <th className="px-6 py-3 text-center">Actions</th>
    </tr>

    {/* Filter Row */}
    <tr className="bg-gradient-to-r from-gray-600 to-gray-700 border-b">
      <th className="px-6 py-2">
        <input
          type="text"
          placeholder="Search ID"
          className="w-full border border-slate-400 rounded px-2 py-1 text-xs focus:ring focus:ring-indigo-200"
          value={filters.ticket}
          onChange={(e) => setFilters({ ...filters, ticket: e.target.value })}
        />
      </th>
      <th className="px-6 py-2">
        <input
          type="text"
          placeholder="Search client"
          className="w-full border border-slate-400 rounded px-2 py-1 text-xs focus:ring focus:ring-indigo-200"
          value={filters.client}
          onChange={(e) => setFilters({ ...filters, client: e.target.value })}
        />
      </th>
      <th className="px-6 py-2">
        <input
          type="text"
          placeholder="Room No"
          className="w-full border border-slate-400 rounded px-2 py-1 text-xs focus:ring focus:ring-indigo-200"
          value={filters.room}
          onChange={(e) => setFilters({ ...filters, room: e.target.value })}
        />
      </th>
      <th className="px-6 py-2">
        <input
          type="text"
          placeholder="Phone"
          className="w-full border border-slate-400 rounded px-2 py-1 text-xs focus:ring focus:ring-indigo-200"
          value={filters.phone}
          onChange={(e) => setFilters({ ...filters, phone: e.target.value })}
        />
      </th>
      <th className="px-6 py-2">
        <select
          className="w-full bg-gray-700 border border-slate-400 rounded px-2 py-1 text-xs focus:ring focus:ring-indigo-200"
          value={filters.staff}
          onChange={(e) => setFilters({ ...filters, staff: e.target.value })}
        >
          <option value="">All</option>
          {staff.map((s) => (
            <option key={s.id} value={s.name} >
              {s.name}
            </option>
          ))}
        </select>
      </th>
      <th className="px-6 py-2">
        <select
          className="w-full border border-slate-400 bg-gray-700 rounded px-2 py-1 text-xs focus:ring focus:ring-indigo-200"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="closed">Closed</option>
          <option value="escalated">Escalated</option>
          <option value="completed">Completed</option>
        </select>
      </th>
      <th></th>
    </tr>
  </thead>

  {/* Table Body */}
  <tbody>
    {filteredTickets.length === 0 ? (
      <tr>
        <td colSpan="7" className="text-center text-gray-500 py-8 italic">
          No tickets found.
        </td>
      </tr>
    ) : (
      filteredTickets.slice(0, 10).map((t, i) => (
        <tr
          key={t.id}
          className={`transition hover:bg-indigo-50 ${
            i % 2 === 0 ? "bg-gray-50" : "bg-white"
          }`}
        >
          <td className="px-6 py-3 font-medium text-gray-800">#{t.id}</td>
          <td className="px-6 py-3">{t.name}</td>
          <td className="px-6 py-3">
            {t.room_number || (
              <span className="italic text-gray-400">NULL</span>
            )}
          </td>
          <td className="px-6 py-3">
            {t.phone_number || (
              <span className="italic text-gray-400">NULL</span>
            )}
          </td>
          <td className="px-6 py-3">
            {t.assigned_staff ? (
              <span className="font-medium">{t.assigned_staff.name}</span>
            ) : (
              <span className="italic text-gray-400">Unassigned</span>
            )}
          </td>
          <td className="px-6 py-3 text-center">
            <span
              className={`px-3 py-1.5 rounded-full text-xs font-semibold
                ${t.status === "open" && "bg-yellow-100 text-yellow-700"}
                ${t.status === "in_progress" && "bg-blue-100 text-blue-700"}
                ${t.status === "closed" && "bg-green-100 text-green-700"}
                ${t.status === "escalated" && "bg-red-100 text-red-700"}
                ${t.status === "completed" && "bg-emerald-100 text-emerald-700"}`}
            >
              {t.status.replace("_", " ")}
            </span>
          </td>
          <td className="px-6 py-3 text-center">
            <button
              className="bg-indigo-600 text-white cursor-pointer px-3 py-1.5 rounded-md text-xs hover:bg-indigo-700 transition"
              onClick={() => setSelectedTicket(t)}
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
      </div>

      {/* Status */}
      <div className="mt-5">
        <label className="block text-sm font-semibold mb-1">Status</label>
        <select
          className="border p-2 w-full rounded-md text-sm focus:ring-2 focus:ring-blue-500"
          value={selectedTicket.status}
          onChange={(e) => setSelectedTicket({ ...selectedTicket, status: e.target.value })}
        >
          <option value="open">⚡ Open</option>
          <option value="in_progress">🟡 In Progress</option>
          <option value="escalated">🔴 Escalated</option>
          <option value="completed">🟢 Completed</option>
          <option value="closed">✅ Closed</option>
        </select>
      </div>

      {/* Assign Staff */}
      <div className="mt-5">
        <label className="block text-sm font-semibold mb-1">Assign Staff</label>
        <select
          className="border p-2 w-full rounded-md text-sm focus:ring-2 focus:ring-green-500"
          value={selectedTicket.assigned_to || ''}
          onChange={(e) => setSelectedTicket({ ...selectedTicket, assigned_to: e.target.value })}
        >
          <option value="">Unassigned</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-3 mt-6">
        <button
          className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition cursor-pointer"
          onClick={() => setSelectedTicket(null)}
        >
          Cancel
        </button>
        <button
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow transition cursor-pointer"
          onClick={handleAssignStaff}
        >
          💾 Save
        </button>
      </div>
    </div>
  </div>
)}

      {isClient && <Toaster position="top-center" />}
    </div>
  );
};

export default ICTDashboardPage;