import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import { authClient, captureToken } from "../lib/auth";
import { ShieldCheck } from "phosphor-react-native";

const C = {
  bg: "#080D1A",
  bgCard: "#0D1526",
  bgInput: "#0A1020",
  border: "#1A2744",
  cyan: "#00E5FF",
  blue: "#2979FF",
  green: "#00E676",
  red: "#FF1744",
  text: "#F0F4FF",
  textMuted: "#7B8DB0",
};

export default function SignInScreen() {
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      if (tab === "signup") {
        const res = await authClient.signUp.email(
          { name: form.name, email: form.email, password: form.password },
          { onSuccess: captureToken }
        );
        if (res.error) throw new Error(res.error.message);
      } else {
        const res = await authClient.signIn.email(
          { email: form.email, password: form.password },
          { onSuccess: captureToken }
        );
        if (res.error) throw new Error(res.error.message);
      }
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo */}
          <View style={s.logoContainer}>
            <View style={s.logoIcon}>
              <ShieldCheck size={36} color={C.cyan} weight="duotone" />
            </View>
            <Text style={s.appName}>STC v2</Text>
            <Text style={s.tagline}>Secure. Fast. Private.</Text>
          </View>

          {/* Card */}
          <View style={s.card}>
            {/* Tabs */}
            <View style={s.tabs}>
              {(["signin", "signup"] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[s.tab, tab === t && s.tabActive]}
                  onPress={() => { setTab(t); setError(""); }}
                >
                  <Text style={[s.tabText, tab === t && s.tabTextActive]}>
                    {t === "signin" ? "Sign In" : "Sign Up"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {tab === "signup" && (
              <View style={s.field}>
                <Text style={s.label}>Full Name</Text>
                <TextInput
                  style={s.input}
                  value={form.name}
                  onChangeText={(v) => setForm({ ...form, name: v })}
                  placeholder="John Doe"
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="words"
                />
              </View>
            )}

            <View style={s.field}>
              <Text style={s.label}>Email</Text>
              <TextInput
                style={s.input}
                value={form.email}
                onChangeText={(v) => setForm({ ...form, email: v })}
                placeholder="you@example.com"
                placeholderTextColor={C.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={s.field}>
              <Text style={s.label}>Password</Text>
              <TextInput
                style={s.input}
                value={form.password}
                onChangeText={(v) => setForm({ ...form, password: v })}
                placeholder="••••••••"
                placeholderTextColor={C.textMuted}
                secureTextEntry
              />
            </View>

            {!!error && (
              <View style={s.errorBox}>
                <Text style={s.errorText}>{error}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[s.btn, loading && s.btnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#080D1A" />
              ) : (
                <Text style={s.btnText}>
                  {tab === "signin" ? "Sign In" : "Create Account"}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <Text style={s.footer}>Protected by military-grade encryption</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24 },
  logoContainer: { alignItems: "center", marginBottom: 32 },
  logoIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "#00E5FF15",
    borderWidth: 1,
    borderColor: "#00E5FF44",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: C.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  appName: {
    fontSize: 32,
    fontWeight: "800",
    color: C.cyan,
    letterSpacing: 1,
  },
  tagline: { fontSize: 13, color: C.textMuted, marginTop: 4 },
  card: {
    backgroundColor: C.bgCard,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: C.border,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: C.bg,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  tabActive: {
    backgroundColor: "#00E5FF15",
    borderColor: "#00E5FF33",
  },
  tabText: { fontSize: 13, fontWeight: "500", color: C.textMuted },
  tabTextActive: { color: C.cyan },
  field: { marginBottom: 14 },
  label: { fontSize: 12, color: C.textMuted, marginBottom: 6 },
  input: {
    backgroundColor: C.bgInput,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    color: C.text,
    fontSize: 14,
  },
  errorBox: {
    backgroundColor: "#FF174415",
    borderWidth: 1,
    borderColor: "#FF174433",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: C.red, fontSize: 13 },
  btn: {
    backgroundColor: C.cyan,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 8,
  },
  btnDisabled: { backgroundColor: "#1A2744", opacity: 0.7 },
  btnText: { color: "#080D1A", fontWeight: "700", fontSize: 15 },
  footer: { textAlign: "center", color: C.textMuted, fontSize: 11, marginTop: 24 },
});
