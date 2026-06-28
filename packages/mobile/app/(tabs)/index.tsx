import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Animated,
  Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { api } from "../../lib/api";
import { authClient } from "../../lib/auth";
import { connectVpn, disconnectVpn, onVpnStatus, getVpnState, type VpnState } from "../../lib/vpn";
import { ShieldCheck, WifiHigh, ArrowsLeftRight, Lightning } from "phosphor-react-native";
import { useRouter } from "expo-router";

const C = {
  bg: "#080D1A",
  bgCard: "#0D1526",
  bgTertiary: "#111D35",
  border: "#1A2744",
  cyan: "#00E5FF",
  blue: "#2979FF",
  green: "#00E676",
  red: "#FF1744",
  orange: "#FF6D00",
  text: "#F0F4FF",
  textMuted: "#7B8DB0",
};

function SpeedStat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <View style={ss.statCard}>
      {icon}
      <Text style={ss.statValue}>{value}</Text>
      <Text style={ss.statLabel}>{label}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const qc = useQueryClient();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [vpnState, setVpnState] = useState<VpnState>(getVpnState());
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  // Subscribe to native VPN status changes
  useEffect(() => {
    const unsub = onVpnStatus((state) => {
      setVpnState(state);
      if (state.status === "connected" || state.status === "disconnected") {
        qc.invalidateQueries({ queryKey: ["active-connection"] });
        qc.invalidateQueries({ queryKey: ["my-profile"] });
      }
    });
    return unsub;
  }, []);

  const connectionQuery = useQuery({
    queryKey: ["active-connection"],
    queryFn: async () => (await api.connections.active.$get()).json(),
    refetchInterval: 5000,
  });

  const profileQuery = useQuery({
    queryKey: ["my-profile"],
    queryFn: async () => (await api.users.me.$get()).json(),
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      // Stop real VPN tunnel first
      await disconnectVpn();
      // Then update DB
      return (
        await api.connections.disconnect.$post({
          json: { bytesUsed: Math.random() * 100 * 1024 * 1024 },
        })
      ).json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["active-connection"] });
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
  });

  const isConnected = vpnState.status === "connected" || !!connectionQuery.data?.connection;
  const connecting = vpnState.status === "connecting";
  const conn = connectionQuery.data?.connection;
  const profile = profileQuery.data?.profile;

  // Pulse animation
  useEffect(() => {
    if (isConnected) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, { toValue: 1, duration: 1200, useNativeDriver: false }),
          Animated.timing(glowAnim, { toValue: 0, duration: 1200, useNativeDriver: false }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
      glowAnim.stopAnimation();
      glowAnim.setValue(0);
    }
  }, [isConnected]);

  const btnColor = isConnected ? C.green : connecting ? C.orange : C.cyan;
  const btnLabel = isConnected ? "Disconnect" : connecting ? "Connecting..." : "Connect";

  const handlePress = async () => {
    if (isConnected) {
      await disconnectMutation.mutateAsync();
    } else {
      router.push("/(tabs)/servers");
    }
  };

  const dataUsedGB = ((profile?.dataUsed ?? 0) / 1073741824).toFixed(2);
  const dataLimitGB = ((profile?.dataLimit ?? 10737418240) / 1073741824).toFixed(0);
  const dataPercent = Math.min(100, ((profile?.dataUsed ?? 0) / (profile?.dataLimit ?? 10737418240)) * 100);

  return (
    <SafeAreaView style={ss.safe} edges={["top", "left", "right"]}>
      <ScrollView style={ss.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={ss.header}>
          <View>
            <Text style={ss.greeting}>Hello, {session?.user?.name?.split(" ")[0] ?? "User"} 👋</Text>
            <Text style={ss.subGreeting}>
              {isConnected ? "You're protected" : "You're not protected"}
            </Text>
          </View>
          <View style={[ss.planBadge, profile?.plan === "premium" && ss.planBadgePremium]}>
            <Text style={[ss.planText, profile?.plan === "premium" && ss.planTextPremium]}>
              {(profile?.plan ?? "free").toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Big Connect Button */}
        <View style={ss.connectContainer}>
          <Animated.View style={[ss.connectOuter, { transform: [{ scale: pulseAnim }] }]}>
            <TouchableOpacity
              style={[ss.connectBtn, { borderColor: `${btnColor}66`, shadowColor: btnColor }]}
              onPress={handlePress}
              disabled={disconnectMutation.isPending || connectionQuery.isLoading}
              activeOpacity={0.85}
            >
              {connectionQuery.isLoading ? (
                <ActivityIndicator color={C.cyan} size="large" />
              ) : (
                <>
                  <ShieldCheck size={52} color={btnColor} weight="duotone" />
                  <Text style={[ss.connectLabel, { color: btnColor }]}>{btnLabel}</Text>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>

          {/* Status indicator */}
          <View style={ss.statusRow}>
            <View style={[ss.statusDot, { backgroundColor: isConnected ? C.green : C.red }]} />
            <Text style={ss.statusText}>
              {isConnected
                ? `Connected via ${conn?.server?.name ?? "VPN"}`
                : "Not Connected"}
            </Text>
          </View>
        </View>

        {/* Speed Stats (mock when connected) */}
        {isConnected && (
          <View style={ss.statsRow}>
            <SpeedStat
              label="Download"
              value="48.2 MB/s"
              icon={<ArrowsLeftRight size={20} color={C.cyan} weight="duotone" />}
            />
            <SpeedStat
              label="Upload"
              value="12.6 MB/s"
              icon={<Lightning size={20} color={C.blue} weight="duotone" />}
            />
            <SpeedStat
              label="Ping"
              value={`${conn?.server?.ping ?? 0}ms`}
              icon={<WifiHigh size={20} color={C.green} weight="duotone" />}
            />
          </View>
        )}

        {/* Connected server info */}
        {isConnected && conn?.server && (
          <View style={ss.serverInfo}>
            <Text style={ss.serverInfoLabel}>Connected Server</Text>
            <View style={ss.serverInfoRow}>
              <Text style={ss.serverInfoName}>{conn.server.name}</Text>
              <Text style={ss.serverInfoLocation}>
                {conn.server.city}, {conn.server.countryCode}
              </Text>
            </View>
          </View>
        )}

        {/* Data Usage */}
        <View style={ss.dataCard}>
          <View style={ss.dataHeader}>
            <Text style={ss.dataTitle}>Data Usage</Text>
            <Text style={ss.dataValue}>
              <Text style={{ color: C.cyan }}>{dataUsedGB} GB</Text>
              <Text style={{ color: C.textMuted }}> / {dataLimitGB} GB</Text>
            </Text>
          </View>
          <View style={ss.dataBar}>
            <View
              style={[
                ss.dataFill,
                {
                  width: `${dataPercent}%`,
                  backgroundColor:
                    dataPercent > 80 ? C.red : dataPercent > 50 ? C.orange : C.cyan,
                },
              ]}
            />
          </View>
          <Text style={ss.dataRemaining}>
            {(((profile?.dataLimit ?? 10737418240) - (profile?.dataUsed ?? 0)) / 1073741824).toFixed(2)} GB remaining
          </Text>
        </View>

        {/* Quick Actions */}
        <View style={ss.quickActions}>
          <Text style={ss.sectionTitle}>Quick Access</Text>
          <View style={ss.actionGrid}>
            {[
              { label: "Server List", icon: "🌐", onPress: () => router.push("/(tabs)/servers") },
              { label: "World Map", icon: "🗺️", onPress: () => router.push("/(tabs)/map") },
              { label: "Statistics", icon: "📊", onPress: () => router.push("/(tabs)/stats") },
              { label: "Settings", icon: "⚙️", onPress: () => router.push("/(tabs)/settings") },
            ].map(({ label, icon, onPress }) => (
              <TouchableOpacity key={label} style={ss.actionBtn} onPress={onPress}>
                <Text style={{ fontSize: 22 }}>{icon}</Text>
                <Text style={ss.actionLabel}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  greeting: { fontSize: 18, fontWeight: "700", color: C.text },
  subGreeting: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  planBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#00E67615",
    borderWidth: 1,
    borderColor: "#00E67633",
  },
  planBadgePremium: {
    backgroundColor: "#FF6D0015",
    borderColor: "#FF6D0033",
  },
  planText: { fontSize: 10, fontWeight: "700", color: C.green },
  planTextPremium: { color: C.orange },
  connectContainer: { alignItems: "center", paddingVertical: 36 },
  connectOuter: {},
  connectBtn: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "#0D1526",
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 12,
  },
  connectLabel: { fontSize: 14, fontWeight: "700", marginTop: 8 },
  statusRow: { flexDirection: "row", alignItems: "center", marginTop: 16, gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, color: C.textMuted },
  statsRow: {
    flexDirection: "row",
    marginHorizontal: 20,
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: C.bgCard,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
  },
  statValue: {
    fontSize: 13,
    fontWeight: "700",
    color: C.text,
    fontVariant: ["tabular-nums"],
  },
  statLabel: { fontSize: 10, color: C.textMuted },
  serverInfo: {
    marginHorizontal: 20,
    backgroundColor: C.bgCard,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#00E5FF22",
    marginBottom: 16,
  },
  serverInfoLabel: { fontSize: 11, color: C.textMuted, marginBottom: 6 },
  serverInfoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  serverInfoName: { fontSize: 15, fontWeight: "600", color: C.cyan },
  serverInfoLocation: { fontSize: 12, color: C.textMuted },
  dataCard: {
    marginHorizontal: 20,
    backgroundColor: C.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 24,
  },
  dataHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  dataTitle: { fontSize: 13, fontWeight: "600", color: C.text },
  dataValue: { fontSize: 13 },
  dataBar: {
    height: 6,
    backgroundColor: C.bg,
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 6,
  },
  dataFill: { height: "100%", borderRadius: 3 },
  dataRemaining: { fontSize: 11, color: C.textMuted },
  quickActions: { paddingHorizontal: 20, marginBottom: 32 },
  sectionTitle: { fontSize: 14, fontWeight: "600", color: C.text, marginBottom: 12 },
  actionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  actionBtn: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: C.bgCard,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
    gap: 8,
  },
  actionLabel: { fontSize: 12, fontWeight: "500", color: C.textMuted },
});
