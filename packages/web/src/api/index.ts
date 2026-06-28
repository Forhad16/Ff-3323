import { Hono } from "hono";
import { cors } from "hono/cors";
import { auth } from "./auth";
import { serversRoute } from "./routes/servers";
import { connectionsRoute } from "./routes/connections";
import { usersRoute } from "./routes/users";
import { configsRoute } from "./routes/configs";
import { db } from "./database";
import { servers, userProfiles } from "./database/schema";
import { count } from "drizzle-orm";

const app = new Hono()
  .use(
    cors({
      origin: (origin) => origin ?? "*",
      credentials: true,
      exposeHeaders: ["set-auth-token"],
    })
  )
  .on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))
  .basePath("api")
  .get("/health", (c) => c.json({ status: "ok" }, 200))
  .route("/servers", serversRoute)
  .route("/connections", connectionsRoute)
  .route("/users", usersRoute)
  .route("/configs", configsRoute)
  // Seed route (dev only)
  .post("/seed", async (c) => {
    const [existing] = await db.select({ count: count() }).from(servers);
    if (existing.count > 0) return c.json({ message: "Already seeded" }, 200);

    const sampleServers = [
      { name: "US-East-01", country: "United States", city: "New York", countryCode: "US", ip: "104.21.1.1", protocol: "openvpn" as const, load: 45, isPremium: false, lat: 40.7128, lng: -74.006, ping: 12 },
      { name: "US-West-01", country: "United States", city: "Los Angeles", countryCode: "US", ip: "104.21.1.2", protocol: "xray" as const, load: 32, isPremium: false, lat: 34.0522, lng: -118.2437, ping: 18 },
      { name: "UK-London-01", country: "United Kingdom", city: "London", countryCode: "GB", ip: "104.21.2.1", protocol: "openvpn" as const, load: 60, isPremium: false, lat: 51.5074, lng: -0.1278, ping: 45 },
      { name: "DE-Frankfurt-01", country: "Germany", city: "Frankfurt", countryCode: "DE", ip: "104.21.3.1", protocol: "openvpn" as const, load: 55, isPremium: true, lat: 50.1109, lng: 8.6821, ping: 30 },
      { name: "JP-Tokyo-01", country: "Japan", city: "Tokyo", countryCode: "JP", ip: "104.21.4.1", protocol: "xray" as const, load: 70, isPremium: true, lat: 35.6762, lng: 139.6503, ping: 90 },
      { name: "SG-01", country: "Singapore", city: "Singapore", countryCode: "SG", ip: "104.21.5.1", protocol: "openvpn" as const, load: 40, isPremium: true, lat: 1.3521, lng: 103.8198, ping: 80 },
      { name: "CA-Toronto-01", country: "Canada", city: "Toronto", countryCode: "CA", ip: "104.21.6.1", protocol: "wireguard" as const, load: 25, isPremium: false, lat: 43.6532, lng: -79.3832, ping: 20 },
      { name: "AU-Sydney-01", country: "Australia", city: "Sydney", countryCode: "AU", ip: "104.21.7.1", protocol: "openvpn" as const, load: 35, isPremium: true, lat: -33.8688, lng: 151.2093, ping: 140 },
      { name: "NL-Amsterdam-01", country: "Netherlands", city: "Amsterdam", countryCode: "NL", ip: "104.21.8.1", protocol: "xray" as const, load: 50, isPremium: false, lat: 52.3676, lng: 4.9041, ping: 35 },
      { name: "FR-Paris-01", country: "France", city: "Paris", countryCode: "FR", ip: "104.21.9.1", protocol: "openvpn" as const, load: 48, isPremium: false, lat: 48.8566, lng: 2.3522, ping: 38 },
    ];

    await db.insert(servers).values(sampleServers);
    return c.json({ message: "Seeded successfully", count: sampleServers.length }, 200);
  });

export type AppType = typeof app;
export default app;
