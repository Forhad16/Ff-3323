import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import { servers } from "./packages/web/src/api/database/schema";

const client = createClient({
  url: process.env.DATABASE_URL!,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

const db = drizzle(client);

const newServers = [
  {
    name: "STC-SAWA-Trojan",
    country: "Saudi Arabia",
    city: "Riyadh",
    countryCode: "SA",
    ip: "185.212.57.1",
    protocol: "xray" as const,
    load: 20,
    isPremium: false,
    isActive: true,
    lat: 24.7136,
    lng: 46.6753,
    ping: 15,
    totalConnections: 0,
  },
  {
    name: "STC-FreeNet-VRay-2",
    country: "Saudi Arabia",
    city: "Jeddah",
    countryCode: "SA",
    ip: "185.212.57.2",
    protocol: "xray" as const,
    load: 18,
    isPremium: false,
    isActive: true,
    lat: 21.4858,
    lng: 39.1925,
    ping: 18,
    totalConnections: 0,
  },
];

await db.insert(servers).values(newServers);
console.log("✅ Inserted 2 STC servers successfully.");
process.exit(0);
