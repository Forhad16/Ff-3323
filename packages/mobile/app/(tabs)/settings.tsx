import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { api } from "../../lib/api";
import { fetchApi } from "../../lib/fetchApi";
import { authClient } from "../../lib/auth";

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
  purple: "#8B5CF6",
  green: "#10B981",
};

export default function SettingsScreen() {
  const router = useRouter();
  const qc = useQueryClient();

  const { data: profileData } = useQuery({
    queryKey: ["my-profile"],
    queryFn: async () => fetchApi<{ user: any; profile: any }>("/users/me"),
  });

  const { data: settingsData } = useQuery({
    queryKey: ["settings"],
    queryFn: async () =>
      fetchApi<{ killSwitch: boolean; splitTunneling: boolean; autoConnect: boolean; notifications: boolean }>(
        "/users/me/settings"
      ),
  });

  const [killSwitch, setKillSwitch] = useState(false);
  const [splitTunnel, setSplitTunnel] = useState(false);
  const [autoConnect, setAutoConnect] = useState(false);
  const [notifications, setNotifications] = useState(true);

  React.useEffect(() => {
    if (settingsData) {
      setKillSwitch(!!settingsData.killSwitch);
      setSplitTunnel(!!settingsData.splitTunneling);
      setAutoConnect(!!settingsData.autoConnect);
      setNotifications(settingsData.notifications !== false);
    }
  }, [settingsData]);

  const updateSettings = useMutation({
    mutationFn: async (data: { killSwitch?: boolean; splitTunneling?: boolean }) =>
      fetchApi("/users/me/settings", { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings"] }),
  });

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await authClient.signOut();
          qc.clear();
          router.replace("/sign-in");
        },
      },
    ]);
  };

  const me = profileData?.profile ?? profileData?.user;
  const isPremium = me?.plan === "premium";

  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <Text style={s.title}>Settings</Text>
        </View>

        {/* Profile card */}
        <View style={s.profileCard}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{String(me?.name ?? "U")[0].toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.profileName}>{me?.name ?? "User"}</Text>
            <Text style={s.profileEmail}>{me?.email ?? ""}</Text>
          </View>
          <View style={[s.planBadge, isPremium ? s.planPremium : s.planFree]}>
            <Text style={[s.planText, { color: isPremium ? C.purple : C.accent }]}>
              {isPremium ? "PREMIUM" : "FREE"}
            </Text>
          </View>
        </View>

        {/* Upgrade CTA (free only) */}
        {!isPremium && (
          <TouchableOpacity style={s.upgradeBanner} activeOpacity={0.8}>
            <View style={{ flex: 1 }}>
              <Text style={s.upgradeTitle}>Upgrade to Premium</Text>
              <Text style={s.upgradeSub}>Unlock all servers · No data limits · Dedicated IP</Text>
            </View>
            <View style={s.upgradeArrow}>
              <Text style={{ color: "#fff", fontSize: 16 }}>→</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* VPN Protection */}
        <SectionHeader title="VPN Protection" />
        <View style={s.section}>
          <ToggleRow
            icon="🛡️"
            label="Kill Switch"
            description="Block internet if VPN drops"
            value={killSwitch}
            onChange={(v) => { setKillSwitch(v); updateSettings.mutate({ killSwitch: v }); }}
            accentColor={C.danger}
          />
          <Separator />
          <ToggleRow
            icon="✂️"
            label="Split Tunneling"
            description="Route only selected apps through VPN"
            value={splitTunnel}
            onChange={(v) => { setSplitTunnel(v); updateSettings.mutate({ splitTunneling: v }); }}
            accentColor={C.accent}
          />
          <Separator />
          <ToggleRow
            icon="⚡"
            label="Auto Connect"
            description="Connect on launch"
            value={autoConnect}
            onChange={(v) => setAutoConnect(v)}
            accentColor={C.green}
          />
        </View>

        {/* Notifications */}
        <SectionHeader title="Notifications" />
        <View style={s.section}>
          <ToggleRow
            icon="🔔"
            label="Connection Alerts"
            description="Notify when VPN connects/disconnects"
            value={notifications}
            onChange={(v) => setNotifications(v)}
            accentColor={C.warn}
          />
        </View>

        {/* About */}
        <SectionHeader title="About" />
        <View style={s.section}>
          <InfoRow icon="📱" label="App Version" value="2.0.0" />
          <Separator />
          <InfoRow icon="🔐" label="Protocol" value="OpenVPN / Xray" />
        </View>

        {/* Legal */}
        <SectionHeader title="Legal" />
        <View style={s.section}>
          <LinkRow icon="📄" label="Privacy Policy" />
          <Separator />
          <LinkRow icon="📋" label="Terms of Service" />
          <Separator />
          <LinkRow icon="💬" label="Support" />
        </View>

        {/* Sign out */}
        <TouchableOpacity style={s.signOutBtn} onPress={handleSignOut} activeOpacity={0.8}>
          <Text style={s.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={s.sectionHeader}>{title}</Text>;
}

function Separator() {
  return <View style={{ height: 1, backgroundColor: C.border, marginLeft: 60 }} />;
}

function ToggleRow({ icon, label, description, value, onChange, accentColor }: {
  icon: string; label: string; description: string;
  value: boolean; onChange: (v: boolean) => void; accentColor: string;
}) {
  return (
    <View style={s.row}>
      <View style={[s.iconBox, { backgroundColor: accentColor + "20" }]}>
        <Text style={{ fontSize: 16 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.rowLabel}>{label}</Text>
        <Text style={s.rowDesc}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: "#374151", true: accentColor + "60" }}
        thumbColor={value ? accentColor : "#6B7280"}
        ios_backgroundColor="#374151"
      />
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={s.row}>
      <View style={[s.iconBox, { backgroundColor: C.border }]}>
        <Text style={{ fontSize: 16 }}>{icon}</Text>
      </View>
      <Text style={[s.rowLabel, { flex: 1 }]}>{label}</Text>
      <Text style={{ color: C.muted, fontSize: 13 }}>{value}</Text>
    </View>
  );
}

function LinkRow({ icon, label }: { icon: string; label: string }) {
  return (
    <TouchableOpacity style={s.row} activeOpacity={0.7}>
      <View style={[s.iconBox, { backgroundColor: C.border }]}>
        <Text style={{ fontSize: 16 }}>{icon}</Text>
      </View>
      <Text style={[s.rowLabel, { flex: 1 }]}>{label}</Text>
      <Text style={{ color: C.muted, fontSize: 16 }}>›</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  title: { fontSize: 22, fontWeight: "700", color: C.text },
  profileCard: {
    margin: 16, backgroundColor: C.card, borderRadius: 14, padding: 16,
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: C.border,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: C.accent + "20", borderWidth: 2, borderColor: C.accent,
    justifyContent: "center", alignItems: "center",
  },
  avatarText: { color: C.accent, fontWeight: "700", fontSize: 20 },
  profileName: { color: C.text, fontWeight: "600", fontSize: 16 },
  profileEmail: { color: C.muted, fontSize: 13, marginTop: 2 },
  planBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1 },
  planFree: { borderColor: C.accent + "40", backgroundColor: C.accentDim },
  planPremium: { borderColor: C.purple + "40", backgroundColor: C.purple + "15" },
  planText: { fontWeight: "700", fontSize: 11 },
  upgradeBanner: {
    marginHorizontal: 16, marginBottom: 8, backgroundColor: "#1E1040",
    borderRadius: 14, padding: 16, flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderColor: C.purple + "60",
  },
  upgradeTitle: { color: C.text, fontWeight: "700", fontSize: 15 },
  upgradeSub: { color: C.muted, fontSize: 12, marginTop: 3 },
  upgradeArrow: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: C.purple, justifyContent: "center", alignItems: "center",
  },
  sectionHeader: {
    color: C.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1,
    marginHorizontal: 20, marginTop: 16, marginBottom: 6, textTransform: "uppercase",
  },
  section: {
    marginHorizontal: 16, backgroundColor: C.card,
    borderRadius: 14, borderWidth: 1, borderColor: C.border, overflow: "hidden",
  },
  row: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  iconBox: { width: 34, height: 34, borderRadius: 8, justifyContent: "center", alignItems: "center" },
  rowLabel: { color: C.text, fontWeight: "500", fontSize: 14 },
  rowDesc: { color: C.muted, fontSize: 12, marginTop: 2 },
  signOutBtn: {
    margin: 16, backgroundColor: C.danger + "15", borderRadius: 14,
    borderWidth: 1, borderColor: C.danger + "40", padding: 16, alignItems: "center",
  },
  signOutText: { color: C.danger, fontWeight: "700", fontSize: 15 },
});
