import { Hono } from "hono";
import { eq, desc } from "drizzle-orm";
import { db } from "../database";
import { servers } from "../database/schema";
import { authMiddleware, requireAuth, requireAdmin, type HonoVariables } from "../middleware/auth";

export const serversRoute = new Hono<{ Variables: HonoVariables }>()
  .use("*", authMiddleware)
  .get("/", async (c) => {
    const all = await db.select().from(servers).orderBy(servers.country);
    return c.json({ servers: all }, 200);
  })
  .get("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const [server] = await db.select().from(servers).where(eq(servers.id, id));
    if (!server) return c.json({ message: "Not found" }, 404);
    return c.json({ server }, 200);
  })
  .post("/", requireAdmin, async (c) => {
    const body = await c.req.json();
    const [server] = await db.insert(servers).values(body).returning();
    return c.json({ server }, 201);
  })
  .put("/:id", requireAdmin, async (c) => {
    const id = Number(c.req.param("id"));
    const body = await c.req.json();
    const [server] = await db
      .update(servers)
      .set(body)
      .where(eq(servers.id, id))
      .returning();
    return c.json({ server }, 200);
  })
  .delete("/:id", requireAdmin, async (c) => {
    const id = Number(c.req.param("id"));
    await db.delete(servers).where(eq(servers.id, id));
    return c.json({ success: true }, 200);
  });
