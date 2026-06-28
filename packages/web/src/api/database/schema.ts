import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
export * from "./auth-schema";

// Extended user profile (extends Better Auth's user table via userId ref)
export const userProfiles = sqliteTable("user_profiles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().unique(),
  plan: text("plan", { enum: ["free", "premium"] }).notNull().default("free"),
  role: text("role", { enum: ["user", "admin"] }).notNull().default("user"),
  dataUsed: real("data_used").notNull().default(0),
  dataLimit: real("data_limit").notNull().default(10737418240), // 10GB
  killSwitch: integer("kill_switch", { mode: "boolean" }).notNull().default(false),
  splitTunneling: integer("split_tunneling", { mode: "boolean" }).notNull().default(false),
  isBanned: integer("is_banned", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const servers = sqliteTable("servers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  country: text("country").notNull(),
  city: text("city").notNull(),
  countryCode: text("country_code").notNull(),
  ip: text("ip").notNull(),
  protocol: text("protocol", { enum: ["openvpn", "xray", "wireguard"] })
    .notNull()
    .default("openvpn"),
  load: integer("load").notNull().default(0),
  isPremium: integer("is_premium", { mode: "boolean" }).notNull().default(false),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  lat: real("lat").notNull().default(0),
  lng: real("lng").notNull().default(0),
  ping: integer("ping").notNull().default(30),
  totalConnections: integer("total_connections").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Xray/Trojan server configs — stored securely, only returned to authenticated users
export const serverConfigs = sqliteTable("server_configs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  serverId: integer("server_id").notNull().unique(),
  // Common
  configType: text("config_type", { enum: ["trojan", "vless", "vmess", "shadowsocks"] }).notNull(),
  host: text("host").notNull(), // real hostname/IP or Cloudflare tunnel domain
  port: integer("port").notNull(),
  // Xray/Trojan fields
  uuid: text("uuid"), // UUID for vless/vmess
  password: text("password"), // password for trojan/ss
  network: text("network", { enum: ["tcp", "ws", "grpc", "h2"] }).notNull().default("tcp"),
  // TLS
  tls: integer("tls", { mode: "boolean" }).notNull().default(true),
  sni: text("sni"), // Server Name Indication
  fingerprint: text("fingerprint").default("chrome"),
  // WebSocket path (for Cloudflare tunnel)
  wsPath: text("ws_path"),
  wsHost: text("ws_host"), // WS host header
  // Raw config JSON (full xray outbound json, optional override)
  rawConfig: text("raw_config"),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const connections = sqliteTable("connections", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  serverId: integer("server_id").notNull(),
  connectedAt: integer("connected_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  disconnectedAt: integer("disconnected_at", { mode: "timestamp" }),
  bytesUsed: real("bytes_used").notNull().default(0),
  downloadMb: real("download_mb").notNull().default(0),
  uploadMb: real("upload_mb").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
});
