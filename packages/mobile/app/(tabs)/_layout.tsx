import { Tabs } from "expo-router";
import {
  House,
  Globe,
  MapPin,
  ChartBar,
  GearSix,
} from "phosphor-react-native";

const C = {
  bg: "#0D1526",
  border: "#1A2744",
  cyan: "#00E5FF",
  textMuted: "#7B8DB0",
};

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.bg,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: C.cyan,
        tabBarInactiveTintColor: C.textMuted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: "500" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <House size={size} color={color} weight="duotone" />
          ),
        }}
      />
      <Tabs.Screen
        name="servers"
        options={{
          title: "Servers",
          tabBarIcon: ({ color, size }) => (
            <Globe size={size} color={color} weight="duotone" />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: "Map",
          tabBarIcon: ({ color, size }) => (
            <MapPin size={size} color={color} weight="duotone" />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "Stats",
          tabBarIcon: ({ color, size }) => (
            <ChartBar size={size} color={color} weight="duotone" />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, size }) => (
            <GearSix size={size} color={color} weight="duotone" />
          ),
        }}
      />
    </Tabs>
  );
}
