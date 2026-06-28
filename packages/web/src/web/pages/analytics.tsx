import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { BarChart3, TrendingUp, Users, Wifi, Server, Crown } from "lucide-react";

export default function AnalyticsPage() {
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => (await api.users["admin"]["stats"].$get()).json(),
    refetchInterval: 15000,
  });

  const serversQuery = useQuery({
    queryKey: ["servers"],
    queryFn: async () => (await api.servers.$get()).json(),
  });

  const s = stats.data?.stats;
  const servers = serversQuery.data?.servers ?? [];

  // Compute protocol distribution
  const protocolCounts = servers.reduce(
    (acc, sv) => {
      acc[sv.protocol] = (acc[sv.protocol] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const totalServers = servers.length || 1;
  const avgLoad =
    servers.length > 0
      ? Math.round(servers.reduce((a, sv) => a + sv.load, 0) / servers.length)
      : 0;

  const loadDistribution = [
    { label: "Low (0-30%)", count: servers.filter((sv) => sv.load <= 30).length, color: "var(--neon-green)" },
    { label: "Medium (31-70%)", count: servers.filter((sv) => sv.load > 30 && sv.load <= 70).length, color: "var(--neon-orange)" },
    { label: "High (71-100%)", count: servers.filter((sv) => sv.load > 70).length, color: "var(--neon-red)" },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
          Network performance and usage insights
        </p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          {
            label: "Total Users",
            value: s?.totalUsers ?? "—",
            icon: Users,
            color: "var(--neon-cyan)",
          },
          {
            label: "Active Connections",
            value: s?.activeConnections ?? "—",
            icon: Wifi,
            color: "var(--neon-green)",
          },
          {
            label: "Premium Users",
            value: s?.premiumUsers ?? "—",
            icon: Crown,
            color: "var(--neon-orange)",
          },
          {
            label: "Avg Server Load",
            value: `${avgLoad}%`,
            icon: BarChart3,
            color: avgLoad > 70 ? "var(--neon-red)" : "var(--neon-blue)",
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl p-5"
            style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
              style={{ background: `${color}20`, border: `1px solid ${color}40` }}
            >
              <Icon size={18} color={color} />
            </div>
            <div
              className="text-2xl font-bold mb-1"
              style={{ fontFamily: "JetBrains Mono, monospace" }}
            >
              {value}
            </div>
            <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
              {label}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Protocol Distribution */}
        <div
          className="rounded-2xl p-6"
          style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-2 mb-6">
            <Server size={16} color="var(--neon-cyan)" />
            <h2 className="font-semibold text-sm">Protocol Distribution</h2>
          </div>
          <div className="space-y-4">
            {Object.entries(protocolCounts).map(([proto, count]) => {
              const pct = Math.round((count / totalServers) * 100);
              const colorMap: Record<string, string> = {
                openvpn: "var(--neon-cyan)",
                xray: "var(--neon-blue)",
                wireguard: "var(--neon-green)",
              };
              const col = colorMap[proto] ?? "var(--neon-cyan)";
              return (
                <div key={proto}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="uppercase font-medium" style={{ color: col }}>
                      {proto}
                    </span>
                    <span style={{ color: "var(--text-secondary)" }}>
                      {count} servers ({pct}%)
                    </span>
                  </div>
                  <div
                    className="h-2 rounded-full overflow-hidden"
                    style={{ background: "var(--bg-primary)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, background: col }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Server Load Distribution */}
        <div
          className="rounded-2xl p-6"
          style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp size={16} color="var(--neon-cyan)" />
            <h2 className="font-semibold text-sm">Server Load Distribution</h2>
          </div>
          <div className="space-y-4">
            {loadDistribution.map(({ label, count, color }) => {
              const pct = totalServers > 0 ? Math.round((count / totalServers) * 100) : 0;
              return (
                <div key={label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span style={{ color: "var(--text-primary)" }}>{label}</span>
                    <span style={{ color }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div
                    className="h-2 rounded-full overflow-hidden"
                    style={{ background: "var(--bg-primary)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Average load indicator */}
          <div
            className="mt-6 p-4 rounded-xl flex items-center justify-between"
            style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}
          >
            <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Average Load
            </span>
            <span
              className="text-xl font-bold"
              style={{
                fontFamily: "JetBrains Mono, monospace",
                color:
                  avgLoad > 70
                    ? "var(--neon-red)"
                    : avgLoad > 40
                    ? "var(--neon-orange)"
                    : "var(--neon-green)",
              }}
            >
              {avgLoad}%
            </span>
          </div>
        </div>

        {/* Server by country */}
        <div
          className="rounded-2xl p-6 lg:col-span-2"
          style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 size={16} color="var(--neon-cyan)" />
            <h2 className="font-semibold text-sm">Server Load by Region</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {servers.map((sv) => (
              <div
                key={sv.id}
                className="rounded-xl p-3 text-center"
                style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}
              >
                <div className="text-lg mb-1">
                  {sv.countryCode === "US"
                    ? "🇺🇸"
                    : sv.countryCode === "GB"
                    ? "🇬🇧"
                    : sv.countryCode === "DE"
                    ? "🇩🇪"
                    : sv.countryCode === "JP"
                    ? "🇯🇵"
                    : sv.countryCode === "SG"
                    ? "🇸🇬"
                    : sv.countryCode === "CA"
                    ? "🇨🇦"
                    : sv.countryCode === "AU"
                    ? "🇦🇺"
                    : sv.countryCode === "NL"
                    ? "🇳🇱"
                    : sv.countryCode === "FR"
                    ? "🇫🇷"
                    : "🌐"}
                </div>
                <div className="text-xs font-medium truncate">{sv.city}</div>
                <div
                  className="text-xs mt-1"
                  style={{
                    color:
                      sv.load > 70
                        ? "var(--neon-red)"
                        : sv.load > 40
                        ? "var(--neon-orange)"
                        : "var(--neon-green)",
                    fontFamily: "monospace",
                  }}
                >
                  {sv.load}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
