import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";

const { width: SW } = Dimensions.get("window");

const C = {
  bg: "#0A0E1A",
  card: "#111827",
  border: "#1F2937",
  accent: "#00F5C8",
  text: "#F9FAFB",
  muted: "#6B7280",
  warn: "#F59E0B",
  danger: "#EF4444",
  connected: "#10B981",
};

const MAP_W = SW - 32;
const MAP_H = MAP_W * 0.52;

function lngToX(lng: number) {
  return ((lng + 180) / 360) * MAP_W;
}
function latToY(lat: number) {
  return ((90 - lat) / 180) * MAP_H;
}

const FLAG: Record<string, string> = {
  US: "🇺🇸", DE: "🇩🇪", JP: "🇯🇵", SG: "🇸🇬",
  GB: "🇬🇧", AU: "🇦🇺", CA: "🇨🇦", FR: "🇫🇷", NL: "🇳🇱",
};

type Server = {
  id: number;
  name: string;
  country: string;
  city: string;
  countryCode: string;
  isPremium: boolean | number;
  load: number;
  lat: number;
  lng: number;
  ping: number;
};

export default function MapScreen() {
  const [selected, setSelected] = useState<number | null>(null);
  const pulse = useRef(new Animated.Value(1)).current;

  const { data: serversData } = useQuery({
    queryKey: ["servers"],
    queryFn: async () => (await api.servers.$get()).json(),
  });

  const { data: connData } = useQuery({
    queryKey: ["active-connection"],
    queryFn: async () => (await api.connections.active.$get()).json(),
    refetchInterval: 5000,
  });

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.6, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const servers: Server[] = serversData?.servers ?? [];
  const activeServerId = connData?.connection?.serverId;
  const isConnected = !!connData?.connection;

  const selectedServer = servers.find((s) => s.id === selected);

  return (
    <SafeAreaView style={st.safe} edges={["top", "left", "right"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={st.header}>
          <Text style={st.title}>Server Map</Text>
          <View style={st.statusBadge}>
            <View style={[st.dot, { backgroundColor: isConnected ? C.connected : C.danger }]} />
            <Text style={st.statusText}>{isConnected ? "Connected" : "Disconnected"}</Text>
          </View>
        </View>

        {/* Map */}
        <View style={st.mapContainer}>
          <View style={[st.mapBg, { width: MAP_W, height: MAP_H }]}>
            {/* Grid */}
            {[0.25, 0.5, 0.75].map((r) => (
              <View key={`h${r}`} style={[st.gridH, { top: MAP_H * r }]} />
            ))}
            {[0.2, 0.4, 0.6, 0.8].map((r) => (
              <View key={`v${r}`} style={[st.gridV, { left: MAP_W * r }]} />
            ))}
            {/* Continent blobs */}
            <View style={[st.continent, { left: MAP_W * 0.12, top: MAP_H * 0.15, width: MAP_W * 0.15, height: MAP_H * 0.35 }]} />
            <View style={[st.continent, { left: MAP_W * 0.3, top: MAP_H * 0.12, width: MAP_W * 0.08, height: MAP_H * 0.28 }]} />
            <View style={[st.continent, { left: MAP_W * 0.37, top: MAP_H * 0.18, width: MAP_W * 0.12, height: MAP_H * 0.45 }]} />
            <View style={[st.continent, { left: MAP_W * 0.56, top: MAP_H * 0.1, width: MAP_W * 0.22, height: MAP_H * 0.35 }]} />
            <View style={[st.continent, { left: MAP_W * 0.78, top: MAP_H * 0.15, width: MAP_W * 0.14, height: MAP_H * 0.3 }]} />
            <View style={[st.continent, { left: MAP_W * 0.72, top: MAP_H * 0.55, width: MAP_W * 0.1, height: MAP_H * 0.3 }]} />

            {/* Server pins */}
            {servers.map((sv) => {
              const x = lngToX(sv.lng);
              const y = latToY(sv.lat);
              const isActive = sv.id === activeServerId;
              const isSel = selected === sv.id;
              const pinColor = isActive ? C.accent : isSel ? C.warn : sv.isPremium ? "#8B5CF6" : "#3B82F6";
              return (
                <TouchableOpacity
                  key={sv.id}
                  style={[st.pin, { left: x - 8, top: y - 8 }]}
                  onPress={() => setSelected(isSel ? null : sv.id)}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  {isActive && (
                    <Animated.View
                      style={[st.pinPulse, { transform: [{ scale: pulse }], backgroundColor: C.accent + "40" }]}
                    />
                  )}
                  <View style={[st.pinDot, { backgroundColor: pinColor, width: isSel ? 12 : 10, height: isSel ? 12 : 10, borderRadius: isSel ? 6 : 5 }]} />
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Legend */}
          <View style={st.legend}>
            {[{ color: "#3B82F6", label: "Free" }, { color: "#8B5CF6", label: "Premium" }, { color: C.accent, label: "Connected" }].map(({ color, label }) => (
              <View key={label} style={st.legendItem}>
                <View style={[st.legendDot, { backgroundColor: color }]} />
                <Text style={st.legendText}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Selected server card */}
        {selectedServer && (
          <View style={st.infoCard}>
            <View style={st.infoRow}>
              <Text style={{ fontSize: 28 }}>{FLAG[selectedServer.countryCode] ?? "🌐"}</Text>
              <View style={{ flex: 1 }}>
                <Text style={st.infoCity}>{selectedServer.city}, {selectedServer.country}</Text>
                <Text style={st.infoMeta}>Ping: {selectedServer.ping}ms · Load: {selectedServer.load}%</Text>
              </View>
              {selectedServer.isPremium ? (
                <View style={st.proBadge}><Text style={st.proText}>PRO</Text></View>
              ) : null}
            </View>
            <View style={st.loadBar}>
              <View style={[st.loadFill, { width: `${selectedServer.load}%` as any }]} />
            </View>
          </View>
        )}

        {/* Server list */}
        <Text style={st.sectionTitle}>All Servers ({servers.length})</Text>
        {servers.map((sv) => {
          const isActive = sv.id === activeServerId;
          return (
            <TouchableOpacity
              key={sv.id}
              style={[st.serverRow, isActive && st.serverRowActive]}
              onPress={() => setSelected(sv.id)}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 22 }}>{FLAG[sv.countryCode] ?? "🌐"}</Text>
              <View style={{ flex: 1 }}>
                <Text style={st.serverCity}>{sv.city}</Text>
                <Text style={st.serverCountry}>{sv.country}</Text>
              </View>
              {isActive && <View style={[st.dot, { backgroundColor: C.accent }]} />}
              {sv.isPremium && !isActive && (
                <View style={st.miniPro}><Text style={st.miniProText}>PRO</Text></View>
              )}
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12,
  },
  title: { fontSize: 22, fontWeight: "700", color: C.text },
  statusBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: C.card, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: C.border,
  },
  statusText: { color: C.text, fontSize: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  mapContainer: { marginHorizontal: 16, marginBottom: 16 },
  mapBg: {
    backgroundColor: "#0D1526", borderRadius: 12, borderWidth: 1,
    borderColor: C.border, overflow: "hidden", position: "relative",
  },
  gridH: { position: "absolute", left: 0, right: 0, height: 1, backgroundColor: "#1F2937" },
  gridV: { position: "absolute", top: 0, bottom: 0, width: 1, backgroundColor: "#1F2937" },
  continent: { position: "absolute", backgroundColor: "#1A2540", borderRadius: 8, opacity: 0.8 },
  pin: { position: "absolute", width: 16, height: 16, justifyContent: "center", alignItems: "center" },
  pinPulse: { position: "absolute", width: 20, height: 20, borderRadius: 10 },
  pinDot: { zIndex: 2 },
  legend: { flexDirection: "row", paddingTop: 8, paddingLeft: 4 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4, marginRight: 12 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: C.muted, fontSize: 10 },
  infoCard: {
    marginHorizontal: 16, marginBottom: 12, backgroundColor: C.card,
    borderRadius: 12, padding: 14, borderWidth: 1, borderColor: C.accent + "40",
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  infoCity: { color: C.text, fontWeight: "600", fontSize: 15 },
  infoMeta: { color: C.muted, fontSize: 12, marginTop: 2 },
  proBadge: { backgroundColor: "#7C3AED", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  proText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  loadBar: { height: 4, backgroundColor: C.border, borderRadius: 2, marginTop: 10, overflow: "hidden" },
  loadFill: { height: "100%", backgroundColor: C.accent, borderRadius: 2 },
  sectionTitle: { color: C.muted, fontSize: 13, fontWeight: "600", marginHorizontal: 20, marginBottom: 8, letterSpacing: 0.5 },
  serverRow: {
    flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginBottom: 8,
    backgroundColor: C.card, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: C.border, gap: 10,
  },
  serverRowActive: { borderColor: C.accent + "80" },
  serverCity: { color: C.text, fontWeight: "500", fontSize: 14 },
  serverCountry: { color: C.muted, fontSize: 12 },
  miniPro: { backgroundColor: "#7C3AED30", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  miniProText: { color: "#8B5CF6", fontSize: 10, fontWeight: "700" },
});
