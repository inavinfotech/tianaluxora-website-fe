import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { Eye, EyeOff, Lock, AlertCircle } from "lucide-react";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      const roles = user.roles || (user.role ? [user.role] : []);
      if (roles.includes("admin") || user.role === "admin") {
        navigate("/admin");
      }
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await login(email, password);
      if (res.success) {
        const savedToken = localStorage.getItem("token");
        if (savedToken) {
          try {
            const payload = JSON.parse(atob(savedToken.split(".")[1]));
            const roles = payload.roles || (payload.role ? [payload.role] : []);
            if (!roles.includes("admin") && payload.role !== "admin") {
              setError("Access denied: Admin privileges required.");
              setLoading(false);
              return;
            }
          } catch {
            // Ignore invalid token payload format
          }
        }
        navigate("/admin");
      } else {
        setError(res.error || "Invalid email or password");
      }
    } catch {
      setError("An error occurred during sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-portal min-h-screen min-h-[100svh] w-full flex flex-col items-center justify-center px-4 py-8 bg-neutral-50 text-neutral-900">
      <div className="w-full max-w-sm bg-white border border-neutral-200 rounded-xl shadow-xs p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-neutral-950 text-white flex items-center justify-center shrink-0">
            <Lock size={14} />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-neutral-950 leading-tight">
              Tiana Luxora Console
            </h1>
            <p className="text-[11px] text-neutral-500">
              Sign in with your admin account
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-md text-[11px] mb-4 flex items-start gap-2">
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-medium text-neutral-700 mb-1">
              Email
            </label>
            <input
              type="email"
              placeholder="admin@tianaluxora.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-md focus:outline-none focus:border-neutral-900 text-neutral-900 placeholder-neutral-400 text-xs"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-neutral-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 pr-9 bg-white border border-neutral-200 rounded-md focus:outline-none focus:border-neutral-900 text-neutral-900 placeholder-neutral-400 text-xs"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-neutral-950 hover:bg-neutral-800 text-white rounded-md font-medium transition-colors text-xs disabled:opacity-50 mt-2 cursor-pointer"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-neutral-100 text-center">
          <p className="text-[10px] text-neutral-400">
            Tiana Luxora Admin Console
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
