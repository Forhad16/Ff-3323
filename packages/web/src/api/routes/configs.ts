import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../database";
import { servers, serverConfigs, userProfiles } from "../database/schema";
import { authMiddleware, requireAuth, requireAdmin, type HonoVariables } from "../middleware/auth";

export const configsRoute = new Hono<{ Variables: HonoVariables }>()
  .use("*", authMiddleware)
  .use("*", requireAuth)

  // GET /api/configs/:serverId — returns full Xray client config JSON
  .get("/:serverId", async (c) => {
    const user = c.get("user")!;
    const serverId = Number(c.req.param("serverId"));

    // Validate server exists
    const [server] = await db.select().from(servers).where(eq(servers.id, serverId));
    if (!server || !server.isActive) {
      return c.json({ message: "Server not available" }, 404);
    }

    // Check premium restriction
    if (server.isPremium) {
      const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, user.id));
      if (!profile || profile.plan !== "premium") {
        return c.json({ message: "Premium server requires a premium plan" }, 403);
      }
    }

    // Get config
    const [cfg] = await db.select().from(serverConfigs).where(eq(serverConfigs.serverId, serverId));
    if (!cfg) {
      return c.json({ message: "Config not yet available for this server" }, 404);
    }

    // If raw config override exists, return it directly
    if (cfg.rawConfig) {
      return c.json({ config: JSON.parse(cfg.rawConfig) }, 200);
    }

    // Build Xray client config dynamically
    const xrayConfig = buildXrayConfig(cfg, server);
    return c.json({ config: xrayConfig }, 200);
  })

  // Admin: set/update config for a server
  .post("/:serverId", requireAdmin, async (c) => {
    const serverId = Number(c.req.param("serverId"));
    const body = await c.req.json();

    const [existing] = await db.select().from(serverConfigs).where(eq(serverConfigs.serverId, serverId));

    if (existing) {
      const [updated] = await db
        .update(serverConfigs)
        .set({ ...body, updatedAt: new Date() })
        .where(eq(serverConfigs.serverId, serverId))
        .returning();
      return c.json({ config: updated }, 200);
    } else {
      const [created] = await db
        .insert(serverConfigs)
        .values({ serverId, ...body })
        .returning();
      return c.json({ config: created }, 201);
    }
  });

// Build Xray client outbound config from DB fields
function buildXrayConfig(cfg: typeof serverConfigs.$inferSelect, server: typeof servers.$inferSelect) {
  const isWs = cfg.network === "ws";
  const isTrojan = cfg.configType === "trojan";
  const isVless = cfg.configType === "vless";
  const isVmess = cfg.configType === "vmess";

  const streamSettings: any = {
    network: cfg.network,
    security: cfg.tls ? "tls" : "none",
  };

  if (cfg.tls && cfg.sni) {
    streamSettings.tlsSettings = {
      serverName: cfg.sni,
      fingerprint: cfg.fingerprint ?? "chrome",
      allowInsecure: false,
    };
  }

  if (isWs) {
    streamSettings.wsSettings = {
      path: cfg.wsPath ?? "/",
      headers: cfg.wsHost ? { Host: cfg.wsHost } : {},
    };
  }

  let vnext: any = null;
  let servers_cfg: any = null;

  if (isTrojan) {
    servers_cfg = [{
      address: cfg.host,
      port: cfg.port,
      password: cfg.password,
      email: "user@stcvpn",
    }];
  } else if (isVless) {
    vnext = [{
      address: cfg.host,
      port: cfg.port,
      users: [{
        id: cfg.uuid,
        encryption: "none",
        flow: "",
      }],
    }];
  } else if (isVmess) {
    vnext = [{
      address: cfg.host,
      port: cfg.port,
      users: [{
        id: cfg.uuid,
        alterId: 0,
        security: "auto",
      }],
    }];
  }

  const outbound: any = {
    protocol: cfg.configType,
    settings: isTrojan ? { servers: servers_cfg } : { vnext },
    streamSettings,
    tag: `stcvpn-${server.name.toLowerCase().replace(/\s+/g, "-")}`,
  };

  return {
    log: { loglevel: "warning" },
    inbounds: [
      {
        port: 10808,
        listen: "127.0.0.1",
        protocol: "socks",
        settings: { auth: "noauth", udp: true },
        tag: "socks-in",
      },
      {
        port: 10809,
        listen: "127.0.0.1",
        protocol: "http",
        settings: {},
        tag: "http-in",
      },
    ],
    outbounds: [
      outbound,
      { protocol: "freedom", tag: "direct" },
      { protocol: "blackhole", tag: "block" },
    ],
    routing: {
      domainStrategy: "IPIfNonMatch",
      rules: [
        { type: "field", ip: ["geoip:private"], outboundTag: "direct" },
        { type: "field", domain: ["geosite:cn"], outboundTag: "direct" },
      ],
    },
  };
}
