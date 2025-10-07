'use client';
import '../../../app/globals.css';
import Link from 'next/link';
import { FaTachometerAlt, FaTasks, FaCheckCircle, FaClock, FaHeadset, FaFolderOpen } from 'react-icons/fa';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast, { Toaster } from 'react-hot-toast';

const ICTDashboardPage = () => {
  const [userName, setUserName] = useState('A');
  const [isClient, setIsClient] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [userId, setUserId] = useState(null);
  const [token, setToken] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Authentication check function
  const checkAuth = () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const authToken = localStorage.getItem('auth_token');
      
      if (!user || !authToken || !user.name) {
        setIsAuthenticated(false);
        setIsLoading(false);
        router.replace('/auth/signin');
        return false;
      }
      
      setIsAuthenticated(true);
      setUserName(user.name.charAt(0).toUpperCase());
      setUserId(user.id);
      setToken(authToken);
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
      const token = localStorage.getItem('auth_token');
      if (!sessionStorage.getItem('welcomeToastShown')) {
        toast.success(`Welcome back!`, { duration: 4000 });
        sessionStorage.setItem('welcomeToastShown', 'true');
      }
      fetchDashboardData(token);
    }
    setIsLoading(false);
  }, []);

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

    const authInterval = setInterval(() => {
      if (!checkAuth()) {
        toast.error('Session expired. Please log in again.');
      }
    }, 30000);

    return () => clearInterval(authInterval);
  }, [isAuthenticated]);

  const fetchTickets = async (authToken) => {
    try {
      const res = await fetch('http://10.101.108.118/nyuma/public/api/issues/leta', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      setTickets(data);
    } catch (err) {
      console.error('Error fetching tickets:', err);
    }
  };

  // ✅ Update ticket status (complete or escalate)
  const updateTicket = async (id, status) => {
    try {
      const res = await fetch(`http://10.101.108.118/nyuma/public/api/issues/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        toast.success(`Ticket ${status === 'completed' ? 'completed' : 'escalated'} successfully!`);
        fetchTickets(token); // refresh list
      } else {
        const err = await res.json();
        toast.error(err.message || 'Failed to update ticket');
      }
    } catch (error) {
      console.error('Error updating ticket:', error);
      toast.error('Error updating ticket');
    }
  };

  // Update handleLogout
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


    const handleAssignStaff = async () => {
      if (!selectedTicket) return;
      const token = localStorage.getItem('auth_token');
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

  const fetchDashboardData = async (authToken) => {
    try {
      const ticketRes = await fetch('http://10.101.108.118/nyuma/public/api/issues/leta', {
        headers: { Authorization: `Bearer ${authToken}` }
      });

      if (ticketRes.status === 401) {
        setIsAuthenticated(false);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        sessionStorage.removeItem('welcomeToastShown');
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

  // Filter tickets for this ICT staff
  const myTickets = tickets.filter((t) => t.assigned_to === userId);

  // Stats
  const assignedCount = myTickets.length;
  const resolvedCount = myTickets.filter((t) => t.status === 'closed').length;
  const pendingCount = myTickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length;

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
    <>
    {!isClient && userName ? (
      <>Please Sign in</>
    ) : (<>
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
              <Link
                href="/dashboards/ict/ictHome"
                className="relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded font-semibold"
              >
                {pendingCount > 0 && (
                  <div className='rounded-full h-[10px] w-[10px] bg-red-600/90 absolute top-2 right-16 '/>
                )}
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

      {/* Main content */}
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
              <p className="text-gray-500">All assigned tasks</p>
            </div>

            {/* Resolved Tasks */}
            <div className="bg-white p-6 rounded shadow">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-700">Resolved Tasks</h3>
                <FaCheckCircle className="text-green-500" />
              </div>
              <p className="text-3xl font-bold mt-2">{resolvedCount}</p>
              <p className="text-gray-500">Tasks resolved</p>
            </div>

            {/* Pending Tasks */}
            <div className="bg-white p-6 rounded shadow">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-700">Pending Tasks</h3>
                <FaClock className="text-yellow-500" />
              </div>
              <p className="text-3xl font-bold mt-2">{pendingCount}</p>
              <p className="text-gray-500">Tasks awaiting resolution</p>
            </div>
          </div>

          {/* Recent Tasks Table */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4">
            <h3 className="font-semibold text-gray-800 text-lg">Recently Assigned Tasks</h3>
          </div>
          <div className="overflow-x-auto">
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
              </thead>
              <tbody className="text-sm divide-y divide-gray-200">
                {myTickets.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="text-center text-gray-500 py-6"
                    >
                      <div className='italic'>No assigned tasks found.</div>
                    </td>
                  </tr>
                ) : (
                  myTickets.slice(0, 6).map((task) => (
                    <tr
                      key={task.id}
                      className="hover:bg-gray-50 transition-colors text-xs"
                    >
                      <td className="px-6 py-3 font-medium text-gray-800">
                        #{task.id}
                      </td>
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
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {task.status}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-center">
                        {task.status === "open" || task.status === "in_progress" ? (
                          <div className="flex justify-center gap-2">
                            <button
                            className="bg-blue-500 text-white px-3 py-1.5 rounded-md text-xs hover:bg-blue-600 transition cursor-pointer"
                            onClick={() => setSelectedTicket(task)}
                          >
                            View
                          </button>
                            <button
                          onClick={() => updateTicket(task.id, "completed")}
                          className="bg-green-500 text-white px-3 py-1.5 rounded-md text-xs hover:bg-green-600 transition cursor-pointer"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => updateTicket(task.id, "escalated")}
                          className="bg-red-500 text-white px-3 py-1.5 rounded-md text-xs hover:bg-red-600 transition cursor-pointer"
                        >
                          Escalate
                        </button>

                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">
                            <button
                            className="bg-blue-500 text-white px-3 py-1.5 rounded-md text-xs hover:bg-blue-600 transition cursor-pointer"
                            onClick={() => setSelectedTicket(task)}
                          >
                            View
                          </button>
                          </span>
                        )}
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

      {selectedTicket && (
        <div className="fixed inset-0 flex items-center justify-center bg-slate-700/70 bg-opacity-90 backdrop-blur-md z-50">
          <div className="bg-white rounded-lg shadow-lg w-96 p-6 animate-fadeIn">
            <h3 className="text-lg font-bold mb-4">Ticket #{selectedTicket.id}</h3>
            <div className="space-y-2 text-sm">
              <p><strong>Client:</strong> {selectedTicket.name}</p>
              <p><strong>Department:</strong> {selectedTicket.department || 'N/A'}</p>
              <p><strong>Room:</strong> {selectedTicket.room_number || 'N/A'}</p>
              <p><strong>Phone:</strong> {selectedTicket.phone_number || <span className="italic text-gray-400">NULL</span>}</p>
              <p><strong>Description:</strong> {selectedTicket.description}</p>
            </div>

            {/* <label className="block mt-4 text-sm font-semibold">Status</label>
            <select
              className="border p-2 w-full rounded"
              value={selectedTicket.status}
              onChange={(e) => setSelectedTicket({ ...selectedTicket, status: e.target.value })}
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="closed">Closed</option>
              <option value="escalated">Escalated</option>
              <option value="completed">Completed</option>
            </select> */}

            {/* <label className="block mt-4 text-sm font-semibold">Assign Staff</label>
            <select
              className="border p-2 w-full rounded"
              value={selectedTicket.assigned_to || ''}
              onChange={(e) => setSelectedTicket({
                ...selectedTicket,
                assigned_to: e.target.value ? parseInt(e.target.value, 10) : null
              })}
            >
              <option value="">Unassigned</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select> */}

            <div className="flex justify-center space-x-2 mt-6">
              <button
                className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400 cursor-pointer"
                onClick={() => setSelectedTicket(null)}
              >
                Close
              </button>
              {/* <button
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                onClick={handleAssignStaff}
              >
                Save
              </button> */}
            </div>
          </div>
        </div>
      )}
      {isClient && <Toaster position="top-center" />}
    </div> 
    </>)}
    </>
  );
};

export default ICTDashboardPage;
