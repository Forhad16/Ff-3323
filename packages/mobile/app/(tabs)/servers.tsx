import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../../lib/api";
import { connectVpn } from "../../lib/vpn";
import { useRouter } from "expo-router";
import { MagnifyingGlass, Lock, WifiHigh, Check } from "phosphor-react-native";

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

type Server = {
  id: number;
  name: string;
  country: string;
  city: string;
  countryCode: string;
  protocol: string;
  load: number;
  isPremium: boolean | number;
  isActive: boolean | number;
  ping: number;
};

const FLAG_MAP: Record<string, string> = {
  US: "🇺🇸", GB: "🇬🇧", DE: "🇩🇪", JP: "🇯🇵",
  SG: "🇸🇬", CA: "🇨🇦", AU: "🇦🇺", NL: "🇳🇱", FR: "🇫🇷",
};

export default function ServersScreen() {
  const qc = useQueryClient();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "free" | "premium">("all");

  const serversQuery = useQuery({
    queryKey: ["servers"],
    queryFn: async () => (await api.servers.$get()).json(),
  });

  const connectionQuery = useQuery({
    queryKey: ["active-connection"],
    queryFn: async () => (await api.connections.active.$get()).json(),
  });

  const connectMutation = useMutation({
    mutationFn: async ({ serverId, serverName }: { serverId: number; serverName: string }) => {
      // 1. Register connection in DB
      const result = await (await api.connections.connect.$post({ json: { serverId } })).json();
      // 2. Start real VPN tunnel (fetches Xray config from API + starts native tunnel)
      await connectVpn(serverId, serverName);
      return result;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["active-connection"] });
      router.push("/(tabs)");
    },
    onError: (err: any) => {
      alert(err.message || "Failed to connect");
    },
  });

  const servers: Server[] = serversQuery.data?.servers ?? [];
  const activeServerId = connectionQuery.data?.connection?.serverId;

  const filtered = servers.filter((sv) => {
    const matchSearch =
      sv.name.toLowerCase().includes(search.toLowerCase()) ||
      sv.country.toLowerCase().includes(search.toLowerCase()) ||
      sv.city.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === "all" ||
      (filter === "premium" && sv.isPremium) ||
      (filter === "free" && !sv.isPremium);
    return matchSearch && matchFilter;
  });

  const renderServer = ({ item: sv }: { item: Server }) => {
    const isActive = sv.id === activeServerId;
    return (
      <TouchableOpacity
        style={[ss.serverCard, isActive && ss.serverCardActive]}
        onPress={() => !isActive && connectMutation.mutate({ serverId: sv.id, serverName: sv.name })}
        disabled={connectMutation.isPending}
        activeOpacity={0.8}
      >
        <Text style={ss.flag}>{FLAG_MAP[sv.countryCode] ?? "🌐"}</Text>
        <View style={ss.serverInfo}>
          <View style={ss.serverNameRow}>
            <Text style={ss.serverName}>{sv.name}</Text>
            {sv.isPremium && (
              <View style={ss.premiumBadge}>
                <Lock size={9} color={C.orange} />
                <Text style={ss.premiumText}>PRO</Text>
              </View>
            )}
          </View>
          <Text style={ss.serverLocation}>
            {sv.city}, {sv.country}
          </Text>
          <View style={ss.serverMeta}>
            <Text style={[ss.ping, { color: sv.ping < 50 ? C.green : sv.ping < 100 ? C.orange : C.red }]}>
              {sv.ping}ms
            </Text>
            <View style={ss.loadBar}>
              <View
                style={[
                  ss.loadFill,
                  {
                    width: `${sv.load}%`,
                    backgroundColor:
                      sv.load > 70 ? C.red : sv.load > 40 ? C.orange : C.green,
                  },
                ]}
              />
            </View>
            <Text style={ss.loadText}>{sv.load}%</Text>
          </View>
        </View>
        <View style={ss.serverRight}>
          {isActive ? (
            <View style={ss.connectedBadge}>
              <Check size={12} color={C.green} weight="bold" />
            </View>
          ) : connectMutation.isPending && connectMutation.variables === sv.id ? (
            <ActivityIndicator size="small" color={C.cyan} />
          ) : (
            <WifiHigh size={20} color={C.border} weight="duotone" />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={ss.safe} edges={["top", "left", "right"]}>
      <View style={ss.header}>
        <Text style={ss.title}>Servers</Text>
        <Text style={ss.subtitle}>{servers.length} locations worldwide</Text>
      </View>

      {/* Search */}
      <View style={ss.searchContainer}>
        <MagnifyingGlass size={16} color={C.textMuted} />
        <TextInput
          style={ss.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search servers..."
          placeholderTextColor={C.textMuted}
        />
      </View>

      {/* Filter Tabs */}
      <View style={ss.filterRow}>
        {(["all", "free", "premium"] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[ss.filterBtn, filter === f && ss.filterBtnActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[ss.filterText, filter === f && ss.filterTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {serversQuery.isLoading ? (
        <View style={ss.loader}>
          <ActivityIndicator color={C.cyan} size="large" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderServer}
          contentContainerStyle={ss.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 22, fontWeight: "700", color: C.text },
  subtitle: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.bgCard,
    borderRadius: 12,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: C.border,
    gap: 10,
    marginBottom: 12,
  },
  searchInput: { flex: 1, color: C.text, fontSize: 14 },
  filterRow: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginBottom: 12,
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bgCard,
  },
  filterBtnActive: {
    backgroundColor: "#00E5FF15",
    borderColor: "#00E5FF44",
  },
  filterText: { fontSize: 12, color: C.textMuted, fontWeight: "500" },
  filterTextActive: { color: C.cyan },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: 20, paddingBottom: 20 },
  serverCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.bgCard,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: C.border,
    gap: 12,
  },
  serverCardActive: {
    borderColor: "#00E5FF44",
    backgroundColor: "#00E5FF08",
  },
  flag: { fontSize: 28 },
  serverInfo: { flex: 1 },
  serverNameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  serverName: { fontSize: 14, fontWeight: "600", color: C.text },
  premiumBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#FF6D0015",
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "#FF6D0033",
  },
  premiumText: { fontSize: 8, color: C.orange, fontWeight: "700" },
  serverLocation: { fontSize: 11, color: C.textMuted, marginBottom: 6 },
  serverMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  ping: { fontSize: 11, fontWeight: "600", minWidth: 36 },
  loadBar: {
    flex: 1,
    height: 4,
    backgroundColor: C.bg,
    borderRadius: 2,
    overflow: "hidden",
  },
  loadFill: { height: "100%", borderRadius: 2 },
  loadText: { fontSize: 10, color: C.textMuted, minWidth: 28 },
  serverRight: { width: 32, alignItems: "center" },
  connectedBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#00E67615",
    borderWidth: 1,
    borderColor: "#00E67644",
    alignItems: "center",
    justifyContent: "center",
  },
});
