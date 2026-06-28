import { Hono } from "hono";
import { eq, desc, count, sum } from "drizzle-orm";
import { db } from "../database";
import { userProfiles, connections, servers, user as userTable } from "../database/schema";
import { authMiddleware, requireAuth, requireAdmin, type HonoVariables } from "../middleware/auth";

export const usersRoute = new Hono<{ Variables: HonoVariables }>()
  .use("*", authMiddleware)
  // Get current user profile
  .get("/me", requireAuth, async (c) => {
    const u = c.get("user")!;
    let [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, u.id));

    // Auto-create profile if not exists
    if (!profile) {
      [profile] = await db
        .insert(userProfiles)
        .values({ userId: u.id })
        .returning();
    }

    return c.json({ user: { ...u, ...profile }, profile }, 200);
  })
  // Get settings
  .get("/me/settings", requireAuth, async (c) => {
    const u = c.get("user")!;
    let [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, u.id));
    if (!profile) {
      [profile] = await db.insert(userProfiles).values({ userId: u.id }).returning();
    }
    return c.json({ killSwitch: profile.killSwitch, splitTunneling: profile.splitTunneling, autoConnect: false, notifications: true }, 200);
  })
  // Get data usage
  .get("/me/usage", requireAuth, async (c) => {
    const u = c.get("user")!;
    const rows = await db
      .select({ totalDown: sum(connections.downloadMb), totalUp: sum(connections.uploadMb) })
      .from(connections)
      .where(eq(connections.userId, u.id));
    const usedMb = Math.round((Number(rows[0]?.totalDown ?? 0) + Number(rows[0]?.totalUp ?? 0)));
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, u.id));
    const limitMb = profile?.plan === "premium" ? 102400 : 5120;
    return c.json({ usedMb, limitMb, plan: profile?.plan ?? "free" }, 200);
  })
  // Update settings
  .patch("/me/settings", requireAuth, async (c) => {
    const u = c.get("user")!;
    const body = await c.req.json();
    const allowed = {
      killSwitch: body.killSwitch,
      splitTunneling: body.splitTunneling,
    };
    const [profile] = await db
      .update(userProfiles)
      .set(allowed)
      .where(eq(userProfiles.userId, u.id))
      .returning();
    return c.json({ profile }, 200);
  })
  // --- Admin routes ---
  // List all users
  .get("/", requireAdmin, async (c) => {
    const allUsers = await db
      .select({
        user: userTable,
        profile: userProfiles,
      })
      .from(userTable)
      .leftJoin(userProfiles, eq(userProfiles.userId, userTable.id));
    return c.json({ users: allUsers }, 200);
  })
  // Admin stats — must be before /:id to avoid param collision
  .get("/admin/stats", requireAdmin, async (c) => {
    const [totalUsers] = await db.select({ count: count() }).from(userTable);
    const [activeConns] = await db
      .select({ count: count() })
      .from(connections)
      .where(eq(connections.isActive, true));
    const [premiumUsers] = await db
      .select({ count: count() })
      .from(userProfiles)
      .where(eq(userProfiles.plan, "premium"));
    const [totalServers] = await db.select({ count: count() }).from(servers);

    return c.json(
      {
        stats: {
          totalUsers: totalUsers.count,
          activeConnections: activeConns.count,
          premiumUsers: premiumUsers.count,
          totalServers: totalServers.count,
        },
      },
      200
    );
  })
  // Update user plan/role/ban
  .patch("/:id", requireAdmin, async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json();
    const allowed: Record<string, unknown> = {};
    if (body.plan !== undefined) allowed.plan = body.plan;
    if (body.role !== undefined) allowed.role = body.role;
    if (body.isBanned !== undefined) allowed.isBanned = body.isBanned;

    const [profile] = await db
      .update(userProfiles)
      .set(allowed)
      .where(eq(userProfiles.userId, id))
      .returning();
    return c.json({ profile }, 200);
  })
  // Get single user
  .get("/:id", requireAdmin, async (c) => {
    const id = c.req.param("id");
    const [row] = await db
      .select({ user: userTable, profile: userProfiles })
      .from(userTable)
      .leftJoin(userProfiles, eq(userProfiles.userId, userTable.id))
      .where(eq(userTable.id, id));
    if (!row) return c.json({ error: "Not found" }, 404);
    return c.json(row, 200);
  });
