import { Link, useLocation } from "wouter";
import { authClient, clearToken } from "../lib/auth";
import {
  LayoutDashboard,
  Server,
  Users,
  BarChart3,
  Shield,
  LogOut,
  ChevronRight,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/servers", label: "Servers", icon: Server },
  { href: "/users", label: "Users", icon: Users },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const handleLogout = async () => {
    await authClient.signOut();
    clearToken();
    window.location.href = "/sign-in";
  };

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "var(--bg-primary)" }}>
      {/* Sidebar */}
      <aside
        className="w-64 flex flex-col flex-shrink-0"
        style={{
          background: "var(--bg-secondary)",
          borderRight: "1px solid var(--border)",
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center gap-3 px-6 py-5"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #00E5FF22, #2979FF22)",
              border: "1px solid #00E5FF44",
            }}
          >
            <Shield size={20} color="#00E5FF" />
          </div>
          <div>
            <div className="font-bold text-sm gradient-text">STC v2</div>
            <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Admin Panel
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = location === href;
            return (
              <Link key={href} to={href}>
                <div
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all group"
                  style={{
                    background: active
                      ? "linear-gradient(135deg, #00E5FF15, #2979FF15)"
                      : "transparent",
                    border: active ? "1px solid #00E5FF22" : "1px solid transparent",
                    color: active ? "var(--neon-cyan)" : "var(--text-secondary)",
                  }}
                >
                  <Icon size={18} />
                  <span className="text-sm font-medium">{label}</span>
                  {active && (
                    <ChevronRight size={14} className="ml-auto" />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3" style={{ borderTop: "1px solid var(--border)" }}>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl transition-all text-sm"
            style={{ color: "var(--text-secondary)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = "#FF1744";
              (e.currentTarget as HTMLElement).style.background = "#FF174410";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)";
              (e.currentTarget as HTMLElement).style.background = "transparent";
            }}
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
