import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { fetchApi } from "../../lib/fetchApi";

const C = {
  bg: "#0A0E1A",
  card: "#111827",
  border: "#1F2937",
  accent: "#00F5C8",
  accentDim: "#00F5C815",
  text: "#F9FAFB",
  muted: "#6B7280",
  warn: "#F59E0B",
  danger: "#EF4444",
  connected: "#10B981",
  purple: "#8B5CF6",
};

function formatBytes(mb: number) {
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
  return `${mb.toFixed(0)} MB`;
}

function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const FLAG: Record<string, string> = {
  US: "🇺🇸", DE: "🇩🇪", JP: "🇯🇵", SG: "🇸🇬",
  GB: "🇬🇧", AU: "🇦🇺", CA: "🇨🇦", FR: "🇫🇷", NL: "🇳🇱",
};

function BarChart({ data, label }: { data: number[]; label: string }) {
  const max = Math.max(...data, 1);
  return (
    <View>
      <Text style={s.chartLabel}>{label}</Text>
      <View style={s.barChart}>
        {data.map((v, i) => (
          <View key={i} style={s.barCol}>
            <View style={[s.bar, { height: `${(v / max) * 100}%` as any }]} />
          </View>
        ))}
      </View>
      <View style={s.barDays}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <Text key={d} style={s.barDay}>{d}</Text>
        ))}
      </View>
    </View>
  );
}

export default function StatsScreen() {
  const [tab, setTab] = useState<"usage" | "history">("usage");

  const { data: connData } = useQuery({
    queryKey: ["active-connection"],
    queryFn: async () => (await api.connections.active.$get()).json(),
    refetchInterval: 5000,
  });

  const { data: histData } = useQuery({
    queryKey: ["connection-history"],
    queryFn: async () => (await api.connections.history.$get()).json(),
    enabled: tab === "history",
  });

  const { data: usageData } = useQuery({
    queryKey: ["data-usage"],
    queryFn: async () => fetchApi<{ usedMb: number; limitMb: number; plan: string }>("/users/me/usage"),
  });

  const weeklyDown = [120, 340, 210, 480, 160, 290, 380];
  const weeklyUp = [40, 80, 60, 120, 50, 90, 110];

  const totalUsed = usageData?.usedMb ?? 0;
  const totalLimit = usageData?.limitMb ?? 5120;
  const pct = Math.min((totalUsed / totalLimit) * 100, 100);
  const pctColor = pct > 80 ? C.danger : pct > 60 ? C.warn : C.accent;

  const isConnected = !!connData?.connection;
  const conn = connData?.connection;

  const history: any[] = histData?.history ?? [];

  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <Text style={s.title}>Statistics</Text>
        </View>

        {/* Current session card */}
        {isConnected && (
          <View style={s.sessionCard}>
            <View style={s.sessionHeader}>
              <View style={[s.dot, { backgroundColor: C.connected }]} />
              <Text style={s.sessionTitle}>Active Session</Text>
            </View>
            <View style={s.sessionStats}>
              <StatItem label="Server" value={conn?.server?.name ?? "–"} />
              <Divider />
              <StatItem label="Ping" value={`${conn?.server?.ping ?? 0}ms`} color={C.warn} />
              <Divider />
              <StatItem label="Protocol" value={conn?.server?.protocol?.toUpperCase() ?? "–"} color={C.accent} />
            </View>
          </View>
        )}

        {/* Speed cards (mock) */}
        <View style={s.speedRow}>
          <View style={[s.speedCard, { borderColor: C.accent + "40" }]}>
            <Text style={s.speedArrow}>↓</Text>
            <Text style={[s.speedVal, { color: C.accent }]}>
              {isConnected ? "48.2" : "0.0"}
            </Text>
            <Text style={s.speedUnit}>Mbps</Text>
            <Text style={s.speedLabel}>Download</Text>
          </View>
          <View style={[s.speedCard, { borderColor: C.purple + "40" }]}>
            <Text style={s.speedArrow}>↑</Text>
            <Text style={[s.speedVal, { color: C.purple }]}>
              {isConnected ? "12.6" : "0.0"}
            </Text>
            <Text style={s.speedUnit}>Mbps</Text>
            <Text style={s.speedLabel}>Upload</Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={s.tabs}>
          <TouchableOpacity style={[s.tabBtn, tab === "usage" && s.tabActive]} onPress={() => setTab("usage")}>
            <Text style={[s.tabText, tab === "usage" && s.tabTextActive]}>Data Usage</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.tabBtn, tab === "history" && s.tabActive]} onPress={() => setTab("history")}>
            <Text style={[s.tabText, tab === "history" && s.tabTextActive]}>History</Text>
          </TouchableOpacity>
        </View>

        {tab === "usage" ? (
          <>
            {/* Usage card */}
            <View style={s.card}>
              <Text style={s.cardTitle}>Monthly Data</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                {/* Ring */}
                <View style={[s.ring, { borderColor: C.border }]}>
                  <View style={[s.ringFill, { borderColor: pctColor }]} />
                  <View style={s.ringInner}>
                    <Text style={[s.ringPct, { color: pctColor }]}>{pct.toFixed(0)}%</Text>
                    <Text style={s.ringLabel}>used</Text>
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.usedText}>{formatBytes(totalUsed)}</Text>
                  <Text style={s.limitText}>of {formatBytes(totalLimit)} used</Text>
                  <View style={s.usageBar}>
                    <View style={[s.usageFill, { width: `${pct}%` as any, backgroundColor: pctColor }]} />
                  </View>
                  <Text style={[s.limitText, { marginTop: 4 }]}>{formatBytes(totalLimit - totalUsed)} remaining</Text>
                </View>
              </View>
            </View>

            {/* Weekly chart */}
            <View style={s.card}>
              <BarChart data={weeklyDown} label="Download this week (MB)" />
              <View style={{ marginTop: 16 }}>
                <BarChart data={weeklyUp} label="Upload this week (MB)" />
              </View>
            </View>

            {/* Totals */}
            <View style={s.card}>
              <Text style={s.cardTitle}>All Time</Text>
              <View style={s.totalsRow}>
                <TotalItem label="Total Down" value="12.4 GB" color={C.accent} />
                <TotalItem label="Total Up" value="3.2 GB" color={C.purple} />
                <TotalItem label="Sessions" value="47" color={C.warn} />
              </View>
            </View>
          </>
        ) : (
          <>
            {history.length === 0 ? (
              <View style={s.center}>
                <Text style={{ fontSize: 40 }}>📡</Text>
                <Text style={{ color: C.muted, marginTop: 8 }}>No connection history yet</Text>
              </View>
            ) : (
              history.map((conn: any) => (
                <View key={conn.id} style={s.historyRow}>
                  <Text style={{ fontSize: 22 }}>{FLAG[conn.server?.countryCode] ?? "🌐"}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.histCity}>{conn.server?.city ?? "Unknown"}</Text>
                    <Text style={s.histMeta}>
                      {conn.connectedAt ? timeAgo(conn.connectedAt) : ""}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={{ color: C.accent, fontSize: 12 }}>↓ {formatBytes(conn.downloadMb ?? 0)}</Text>
                    <Text style={{ color: C.purple, fontSize: 12 }}>↑ {formatBytes(conn.uploadMb ?? 0)}</Text>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function StatItem({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ alignItems: "center", flex: 1 }}>
      <Text style={[s.statVal, color ? { color } : {}]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

function Divider() {
  return <View style={{ width: 1, height: 36, backgroundColor: C.border }} />;
}

function TotalItem({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ alignItems: "center", flex: 1 }}>
      <Text style={[{ fontSize: 18, fontWeight: "700" }, { color }]}>{value}</Text>
      <Text style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  title: { fontSize: 22, fontWeight: "700", color: C.text },
  dot: { width: 8, height: 8, borderRadius: 4 },
  sessionCard: {
    margin: 16, backgroundColor: C.card, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: C.connected + "40",
  },
  sessionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  sessionTitle: { color: C.connected, fontWeight: "600", fontSize: 14 },
  sessionStats: { flexDirection: "row", alignItems: "center" },
  statVal: { color: C.text, fontWeight: "700", fontSize: 15 },
  statLabel: { color: C.muted, fontSize: 10, marginTop: 2 },
  speedRow: { flexDirection: "row", marginHorizontal: 16, gap: 12, marginBottom: 4 },
  speedCard: {
    flex: 1, backgroundColor: C.card, borderRadius: 14, borderWidth: 1,
    padding: 16, alignItems: "center",
  },
  speedArrow: { color: C.muted, fontSize: 18, marginBottom: 2 },
  speedVal: { fontSize: 28, fontWeight: "700" },
  speedUnit: { color: C.muted, fontSize: 12 },
  speedLabel: { color: C.muted, fontSize: 11, marginTop: 4 },
  tabs: {
    flexDirection: "row", marginHorizontal: 16, marginVertical: 12,
    backgroundColor: C.card, borderRadius: 10, padding: 4,
    borderWidth: 1, borderColor: C.border,
  },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center" },
  tabActive: { backgroundColor: C.accentDim },
  tabText: { color: C.muted, fontWeight: "500", fontSize: 13 },
  tabTextActive: { color: C.accent, fontWeight: "700" },
  card: {
    marginHorizontal: 16, marginBottom: 12, backgroundColor: C.card,
    borderRadius: 14, padding: 16, borderWidth: 1, borderColor: C.border,
  },
  cardTitle: { color: C.text, fontWeight: "600", fontSize: 14, marginBottom: 12 },
  usedText: { color: C.text, fontWeight: "700", fontSize: 20 },
  limitText: { color: C.muted, fontSize: 12, marginTop: 2 },
  usageBar: { height: 6, backgroundColor: C.border, borderRadius: 3, marginTop: 8, overflow: "hidden" },
  usageFill: { height: "100%", borderRadius: 3 },
  ring: {
    width: 80, height: 80, borderRadius: 40, borderWidth: 6,
    justifyContent: "center", alignItems: "center",
  },
  ringFill: {
    position: "absolute", width: 80, height: 80, borderRadius: 40, borderWidth: 6,
    borderTopColor: C.accent, borderRightColor: C.accent,
    borderBottomColor: "transparent", borderLeftColor: "transparent",
  },
  ringInner: { alignItems: "center" },
  ringPct: { fontSize: 16, fontWeight: "700" },
  ringLabel: { color: C.muted, fontSize: 9 },
  chartLabel: { color: C.muted, fontSize: 11, marginBottom: 8 },
  barChart: { height: 80, flexDirection: "row", alignItems: "flex-end", gap: 4 },
  barCol: { flex: 1, height: "100%", justifyContent: "flex-end" },
  bar: { backgroundColor: C.accent + "80", borderRadius: 3, minHeight: 4 },
  barDays: { flexDirection: "row", marginTop: 4 },
  barDay: { flex: 1, color: C.muted, fontSize: 9, textAlign: "center" },
  totalsRow: { flexDirection: "row" },
  historyRow: {
    flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginBottom: 8,
    backgroundColor: C.card, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: C.border, gap: 10,
  },
  histCity: { color: C.text, fontWeight: "500", fontSize: 14 },
  histMeta: { color: C.muted, fontSize: 12, marginTop: 2 },
  center: { alignItems: "center", paddingVertical: 40 },
});
