"use client";
import "../../../app/globals.css";
import Link from "next/link";
import { useRouter } from 'next/navigation';
import {
  FaTachometerAlt,
  FaHeadset,
  FaFolderOpen,
  FaUsers,
  FaEdit,
  FaTrash,
  FaTicketAlt,
  FaLevelUpAlt,
  FaCheckCircle,
  FaUser,
} from "react-icons/fa";
import { useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";

export default function AdminUsers() {
  const router = useRouter(); 
  const [users, setUsers] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [staff, setStaff] = useState([]);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "",
    password: "",
  });
  const [tickets, setTickets] = useState([]);
  const [filters, setFilters] = useState({
    ticket: "",
    client: "",
    room: "",
    phone: "",
    staff: "",
    status: ""
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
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

  const fetchDashboardData = async (token) => {
  try {
    const ticketRes = await fetch('http://10.101.108.118/nyuma/public/api/issues/leta', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const ticketsData = await ticketRes.json();

    // ✅ No filter → keep ALL statuses (open, in_progress, closed, escalated, completed)
    setTickets(ticketsData);

    const staffRes = await fetch('http://10.101.108.118/nyuma/public/api/users/ict-staff', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const staffData = await staffRes.json();
    setStaff(staffData);
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
  }
};


  // Fetch all users
  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (!token || !user) {
      router.replace('/auth/signin');
      return;
    }

    // Fetch users
    fetch("http://10.101.108.118/nyuma/public/api/users", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load users");
        return res.json();
      })
      .then((data) => setUsers(data))
      .catch(() => {
        toast.error("Failed to load users");
        router.replace('/auth/signin');
      });

    fetchDashboardData(token);
  }, [router]);

  const handleEditClick = (user) => {
    setEditingUser(user.id);
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      password: "",
    });
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("auth_token");
    try {
      const res = await fetch(
        `http://10.101.108.118/nyuma/public/api/users/${editingUser}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        }
      );
      if (!res.ok) throw new Error("Failed to update user");
      const updated = await res.json();
      toast.success("User updated successfully");
      setEditingUser(null);
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleDeleteUser = async (id) => {
    const token = localStorage.getItem("auth_token");
    if (!confirm("Are you sure you want to delete this user?")) return;
    try {
      const res = await fetch(
        `http://10.101.108.118/nyuma/public/api/users/${id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) throw new Error("Failed to delete user");
      toast.success("User deleted");
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (error) {
      toast.error(error.message);
    }
  };

    const assignedCount = tickets.filter(t => t.assigned_to).length;
    const resolvedCount = tickets.filter(t => t.status === 'closed').length;
    const escalatedCount = tickets.filter(t => t.status === 'escalated').length;
    const completedCount = tickets.filter(t => t.status === 'completed').length;
    const pendingCount = tickets.filter(t => t.status === 'open' || t.status === 'in_progress' ).length;
    console.log(tickets);

    const handleLogout = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      await fetch(`http://10.101.108.118/nyuma/public/api/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('welcomeToastShown');
      toast.success("Logged out successfully");
      router.replace('/auth/signin');
    }
  };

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

  return (
    <div>
      <Toaster />
      {/* Sidebar */}
      <aside className="fixed top-0 left-0 h-screen w-64 bg-neutral-700/90 text-white flex flex-col shadow-lg">
        <div className="p-[20px] text-2xl bg-neutral-700 font-bold flex items-center space-x-2 border-b border-neutral-600">
          <FaHeadset className="text-2xl text-indigo-400" />
          <h1 className="text-[16px] font-bold">SDEP TECH SUPPORT</h1>
        </div>
        <nav className="flex-1 p-4">
          <ul className="space-y-4">
            <li>
              <Link
                href="/dashboards/admin/adminHome"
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
              <Link href="/dashboards/admin/profiles" className="font-semibold relative flex items-center space-x-3 hover:bg-indigo-700 p-2 rounded">
                <FaUser className='text-gray-900' />
                <span>Profiles</span>
              </Link>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-6 bg-gray-50 min-h-screen">
        <h2 className="text-xl font-bold mb-6 text-gray-800">
          User Management
        </h2>
        <div className="overflow-x-auto rounded-lg shadow-lg">
          <table className="min-w-full text-sm text-gray-700 bg-white rounded-lg overflow-hidden">
            <thead className="bg-gray-700/90 text-white text-left">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Password</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user, index) =>
                editingUser === user.id ? (
                  <tr
                    key={user.id}
                    className={`${
                      index % 2 === 0 ? "bg-gray-50" : "bg-white"
                    } hover:bg-indigo-50`}
                  >
                    <td className="p-3">{user.id}</td>
                    <td className="p-3">
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        className="border px-2 py-1 rounded w-full"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        className="border px-2 py-1 rounded w-full"
                      />
                    </td>
                    <td className="p-3">
                      <select
                        value={formData.role}
                        onChange={(e) =>
                          setFormData({ ...formData, role: e.target.value })
                        }
                        className="border px-2 py-1 rounded w-full"
                      >
                        <option value="user">User</option>
                        <option value="ict">ICT</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <input
                        type="password"
                        placeholder="New password"
                        value={formData.password}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            password: e.target.value,
                          })
                        }
                        className="border px-2 py-1 rounded w-full"
                      />
                    </td>
                    <td className="p-3 flex space-x-2">
                      <button
                        onClick={handleUpdateUser}
                        className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingUser(null)}
                        className="bg-gray-500 text-white px-3 py-1 rounded hover:bg-gray-600"
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                ) : (
                  <tr
                    key={user.id}
                    className={`${
                      index % 2 === 0 ? "bg-gray-50" : "bg-white"
                    } hover:bg-indigo-50 transition`}
                  >
                    <td className="p-3 font-medium">{user.id}</td>
                    <td className="p-3">{user.name}</td>
                    <td className="p-3">{user.email}</td>
                    <td className="p-3 capitalize">{user.role}</td>
                    <td className="p-3 text-gray-400 italic">••••••</td>
                    <td className="p-3 flex space-x-3">
                      <button
                        onClick={() => handleEditClick(user)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
