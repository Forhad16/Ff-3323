import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { Users, Server, Wifi, Crown, TrendingUp, Activity } from "lucide-react";

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  sub?: string;
}) {
  return (
    <div
      className="rounded-2xl p-6 fade-in"
      style={{
        background: "var(--bg-secondary)",
        border: "1px solid var(--border)",
      }}
    >
      <div className="flex items-start justify-between mb-4">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: `${color}20`, border: `1px solid ${color}40` }}
        >
          <Icon size={20} color={color} />
        </div>
        <TrendingUp size={14} color="var(--neon-green)" />
      </div>
      <div className="text-3xl font-bold mb-1" style={{ fontFamily: "JetBrains Mono, monospace" }}>
        {value}
      </div>
      <div className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
        {label}
      </div>
      {sub && (
        <div className="text-xs mt-1" style={{ color }}>
          {sub}
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => (await api.users["admin"]["stats"].$get()).json(),
    refetchInterval: 10000,
  });

  const serversQuery = useQuery({
    queryKey: ["servers"],
    queryFn: async () => (await api.servers.$get()).json(),
  });

  const s = stats.data?.stats;
  const servers = serversQuery.data?.servers ?? [];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
          Real-time overview of STC v2 network
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total Users"
          value={stats.isLoading ? "—" : s?.totalUsers ?? 0}
          icon={Users}
          color="var(--neon-cyan)"
          sub="Registered accounts"
        />
        <StatCard
          label="Active Connections"
          value={stats.isLoading ? "—" : s?.activeConnections ?? 0}
          icon={Wifi}
          color="var(--neon-green)"
          sub="Live right now"
        />
        <StatCard
          label="Premium Users"
          value={stats.isLoading ? "—" : s?.premiumUsers ?? 0}
          icon={Crown}
          color="var(--neon-orange)"
          sub="Paying subscribers"
        />
        <StatCard
          label="Total Servers"
          value={stats.isLoading ? "—" : s?.totalServers ?? 0}
          icon={Server}
          color="var(--neon-blue)"
          sub="Across all regions"
        />
      </div>

      {/* Server Status Table */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
      >
        <div
          className="px-6 py-4 flex items-center gap-2"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <Activity size={16} color="var(--neon-cyan)" />
          <h2 className="font-semibold text-sm">Server Status</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["Server", "Location", "Protocol", "Load", "Ping", "Status"].map((h) => (
                  <th
                    key={h}
                    className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {serversQuery.isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-6 py-4">
                          <div
                            className="h-4 rounded"
                            style={{ background: "var(--bg-tertiary)", width: "60%" }}
                          />
                        </td>
                      ))}
                    </tr>
                  ))
                : servers.slice(0, 8).map((sv) => (
                    <tr
                      key={sv.id}
                      style={{ borderBottom: "1px solid var(--border)" }}
                      onMouseEnter={(e) =>
                        ((e.currentTarget as HTMLElement).style.background =
                          "var(--bg-tertiary)")
                      }
                      onMouseLeave={(e) =>
                        ((e.currentTarget as HTMLElement).style.background = "transparent")
                      }
                    >
                      <td className="px-6 py-4 font-medium">{sv.name}</td>
                      <td className="px-6 py-4" style={{ color: "var(--text-secondary)" }}>
                        {sv.city}, {sv.countryCode}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className="px-2 py-1 rounded text-xs uppercase"
                          style={{
                            background: "var(--bg-tertiary)",
                            border: "1px solid var(--border)",
                            color: "var(--neon-cyan)",
                          }}
                        >
                          {sv.protocol}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-16 h-1.5 rounded-full overflow-hidden"
                            style={{ background: "var(--bg-primary)" }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${sv.load}%`,
                                background:
                                  sv.load > 80
                                    ? "var(--neon-red)"
                                    : sv.load > 50
                                    ? "var(--neon-orange)"
                                    : "var(--neon-green)",
                              }}
                            />
                          </div>
                          <span
                            className="text-xs"
                            style={{ color: "var(--text-secondary)", fontFamily: "monospace" }}
                          >
                            {sv.load}%
                          </span>
                        </div>
                      </td>
                      <td
                        className="px-6 py-4 text-xs"
                        style={{
                          fontFamily: "JetBrains Mono, monospace",
                          color: sv.ping < 50 ? "var(--neon-green)" : sv.ping < 100 ? "var(--neon-orange)" : "var(--neon-red)",
                        }}
                      >
                        {sv.ping}ms
                      </td>
                      <td className="px-6 py-4">
                        <span className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full dot-pulse"
                            style={{
                              background: sv.isActive ? "var(--neon-green)" : "var(--neon-red)",
                            }}
                          />
                          <span
                            className="text-xs"
                            style={{
                              color: sv.isActive ? "var(--neon-green)" : "var(--neon-red)",
                            }}
                          >
                            {sv.isActive ? "Online" : "Offline"}
                          </span>
                        </span>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
