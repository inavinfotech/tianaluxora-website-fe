import React, { useState, useEffect } from "react";
import { Search } from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    const name = (u.full_name || "").toLowerCase();
    const email = (u.email || "").toLowerCase();
    return name.includes(q) || email.includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200">
        <div>
          <h1 className="text-base font-semibold text-neutral-950 tracking-tight">Customers</h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Registered customer directory and roles
          </p>
        </div>
        <span className="text-[11px] font-medium text-neutral-500 tabular-nums">
          {filteredUsers.length} users
        </span>
      </div>

      {/* Search Bar */}
      <div className="bg-white px-3 py-2 rounded-lg border border-neutral-200 flex items-center gap-2 max-w-sm">
        <Search size={14} className="text-neutral-400 shrink-0" />
        <input
          type="text"
          placeholder="Search name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-transparent text-[11px] font-medium outline-none placeholder:text-neutral-400 text-neutral-900"
        />
      </div>

      {/* Users List */}
      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-neutral-400 text-[11px]">
            <div className="w-5 h-5 border-2 border-neutral-200 border-t-neutral-900 rounded-full animate-spin mx-auto mb-2" />
            Loading directory...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8 text-center text-neutral-400 text-[11px]">
            No customers found matching "{search}"
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Roles</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-[11px] text-neutral-700">
                {filteredUsers.map((u) => {
                  const roles = u.roles || ["consumer"];
                  return (
                    <tr key={u.user_id || u.email} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-neutral-900 text-white font-semibold text-[10px] flex items-center justify-center shrink-0">
                            {(u.full_name || u.email || "C")[0].toUpperCase()}
                          </div>
                          <span className="font-semibold text-neutral-900">{u.full_name || "Customer"}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-neutral-500 font-mono text-[10px]">{u.email}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {roles.map((r) => (
                            <span
                              key={r}
                              className="px-1.5 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-neutral-700 text-[9px] font-semibold uppercase tracking-wider"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium border ${
                            u.is_active !== false
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-red-50 text-red-700 border-red-200"
                          }`}
                        >
                          {u.is_active !== false ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
