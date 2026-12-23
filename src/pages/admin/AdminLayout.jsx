import React, { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  LayoutDashboard,
  BarChart3,
  Package,
  ShoppingBag,
  Users,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";

const AdminLayout = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        navigate("/admin/login");
        return;
      }
      const roles = user.roles || (user.role ? [user.role] : []);
      if (!roles.includes("admin") && user.role !== "admin") {
        navigate("/admin/login");
      }
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="admin-portal min-h-screen min-h-[100dvh] w-full bg-neutral-50 flex flex-col items-center justify-center text-neutral-900">
        <div className="w-6 h-6 border-2 border-neutral-200 border-t-neutral-900 rounded-full animate-spin mb-2" />
        <p className="text-[11px] font-medium text-neutral-500">Loading workspace...</p>
      </div>
    );
  }

  if (!user) return null;

  const navItems = [
    {
      name: "Overview",
      path: "/admin",
      icon: <LayoutDashboard size={14} />,
      end: true,
    },
    {
      name: "Analytics",
      path: "/admin/analytics",
      icon: <BarChart3 size={14} />,
    },
    {
      name: "Products",
      path: "/admin/products",
      icon: <Package size={14} />,
    },
    {
      name: "Orders",
      path: "/admin/orders",
      icon: <ShoppingBag size={14} />,
    },
    {
      name: "Customers",
      path: "/admin/users",
      icon: <Users size={14} />,
    },
  ];

  return (
    <div className="admin-portal flex flex-col md:flex-row min-h-screen min-h-[100dvh] bg-neutral-50 text-neutral-900 w-full relative text-xs antialiased">
      {/* Mobile Header Bar */}
      <div className="md:hidden w-full bg-white text-neutral-900 px-3.5 py-2.5 flex justify-between items-center fixed top-0 left-0 z-50 border-b border-neutral-200">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-neutral-900 text-white font-bold text-[10px] flex items-center justify-center">
            TL
          </div>
          <div>
            <span className="text-xs font-semibold tracking-tight text-neutral-900 block leading-none">
              Tiana Luxora
            </span>
            <span className="text-[10px] font-medium text-neutral-500">Admin</span>
          </div>
        </div>
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-1.5 text-neutral-700 bg-neutral-100 rounded-md hover:bg-neutral-200 transition-colors cursor-pointer"
        >
          {isSidebarOpen ? <X size={16} /> : <Menu size={16} />}
        </button>
      </div>

      {/* Mobile Drawer Backdrop */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-black/40 z-40 transition-opacity"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`w-52 bg-white text-neutral-800 fixed h-screen border-r border-neutral-200 flex flex-col z-50 transition-transform duration-200
          max-md:top-0 max-md:left-0
          ${isSidebarOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full md:translate-x-0"}`}
      >
        {/* Brand Header */}
        <div className="px-3.5 py-3 border-b border-neutral-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-neutral-950 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
              TL
            </div>
            <div>
              <h2 className="text-xs font-semibold tracking-tight text-neutral-950 leading-none">
                Tiana Luxora
              </h2>
              <p className="text-[10px] font-medium text-neutral-400 mt-0.5">
                Console
              </p>
            </div>
          </div>
          <Link
            to="/"
            target="_blank"
            title="View Storefront"
            className="p-1 text-neutral-400 hover:text-neutral-900 rounded hover:bg-neutral-100 transition-colors"
          >
            <ArrowUpRight size={13} />
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2.5 py-3 space-y-0.5">
          <p className="px-2 pb-1.5 text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
            Workspace
          </p>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={() => setIsSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12px] font-medium transition-colors ${
                  isActive
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
                }`
              }
            >
              <span>{item.icon}</span>
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom User Profile & Logout */}
        <div className="p-2.5 border-t border-neutral-200">
          <div className="p-2 rounded-md bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-6 h-6 rounded-full bg-neutral-900 text-white font-semibold text-[10px] flex items-center justify-center shrink-0">
                {(user.full_name || user.email || "A")[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-neutral-900 truncate leading-tight">
                  {user.full_name || "Admin"}
                </p>
                <p className="text-[10px] text-neutral-500 truncate">{user.email}</p>
              </div>
            </div>

            <button
              onClick={() => {
                logout();
                navigate("/admin/login");
              }}
              title="Sign out"
              className="p-1.5 text-neutral-500 hover:text-neutral-950 hover:bg-neutral-200/70 rounded-md transition-colors cursor-pointer shrink-0"
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 md:ml-52 px-4 py-4 md:px-6 md:py-5 max-w-[1360px] max-md:pt-16 w-full text-neutral-900">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
