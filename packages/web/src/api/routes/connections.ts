import { Hono } from "hono";
import { eq, and, desc } from "drizzle-orm";
import { db } from "../database";
import { connections, servers, userProfiles } from "../database/schema";
import { authMiddleware, requireAuth, type HonoVariables } from "../middleware/auth";

export const connectionsRoute = new Hono<{ Variables: HonoVariables }>()
  .use("*", authMiddleware)
  .use("*", requireAuth)
  // Get active connection
  .get("/active", async (c) => {
    const user = c.get("user")!;
    const [conn] = await db
      .select({
        id: connections.id,
        userId: connections.userId,
        serverId: connections.serverId,
        connectedAt: connections.connectedAt,
        bytesUsed: connections.bytesUsed,
        isActive: connections.isActive,
        server: servers,
      })
      .from(connections)
      .leftJoin(servers, eq(connections.serverId, servers.id))
      .where(and(eq(connections.userId, user.id), eq(connections.isActive, true)));
    return c.json({ connection: conn ?? null }, 200);
  })
  // Connect to a server
  .post("/connect", async (c) => {
    const user = c.get("user")!;
    const { serverId } = await c.req.json();

    // Disconnect any active connections first
    await db
      .update(connections)
      .set({ isActive: false, disconnectedAt: new Date() })
      .where(and(eq(connections.userId, user.id), eq(connections.isActive, true)));

    // Check server exists and is active
    const [server] = await db.select().from(servers).where(eq(servers.id, serverId));
    if (!server || !server.isActive) {
      return c.json({ message: "Server not available" }, 400);
    }

    // Check premium restriction
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, user.id));

    if (server.isPremium && (!profile || profile.plan !== "premium")) {
      return c.json({ message: "Premium server requires a premium plan" }, 403);
    }

    // Create connection
    const [conn] = await db
      .insert(connections)
      .values({ userId: user.id, serverId, isActive: true })
      .returning();

    // Update server load
    await db
      .update(servers)
      .set({
        totalConnections: server.totalConnections + 1,
        load: Math.min(100, server.load + 1),
      })
      .where(eq(servers.id, serverId));

    return c.json({ connection: conn }, 201);
  })
  // Disconnect
  .post("/disconnect", async (c) => {
    const user = c.get("user")!;
    const { bytesUsed = 0 } = await c.req.json().catch(() => ({}));

    const [conn] = await db
      .update(connections)
      .set({ isActive: false, disconnectedAt: new Date(), bytesUsed })
      .where(and(eq(connections.userId, user.id), eq(connections.isActive, true)))
      .returning();

    // Update user data usage
    if (bytesUsed > 0) {
      const [profile] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, user.id));
      if (profile) {
        await db
          .update(userProfiles)
          .set({ dataUsed: profile.dataUsed + bytesUsed })
          .where(eq(userProfiles.userId, user.id));
      }
    }

    return c.json({ success: true }, 200);
  })
  // History
  .get("/history", async (c) => {
    const user = c.get("user")!;
    const history = await db
      .select({
        id: connections.id,
        connectedAt: connections.connectedAt,
        disconnectedAt: connections.disconnectedAt,
        bytesUsed: connections.bytesUsed,
        server: servers,
      })
      .from(connections)
      .leftJoin(servers, eq(connections.serverId, servers.id))
      .where(eq(connections.userId, user.id))
      .orderBy(desc(connections.connectedAt))
      .limit(50);
    return c.json({ history }, 200);
  });
