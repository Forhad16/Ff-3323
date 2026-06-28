import { createMiddleware } from "hono/factory";
import { auth } from "../auth";

type AuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type AuthSession = {
  id: string;
  userId: string;
  expiresAt: Date;
};

export type HonoVariables = {
  user: AuthUser | null;
  session: AuthSession | null;
};

export const authMiddleware = createMiddleware<{ Variables: HonoVariables }>(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  c.set("user", (session?.user as AuthUser) ?? null);
  c.set("session", (session?.session as AuthSession) ?? null);
  return next();
});

export const requireAuth = createMiddleware<{ Variables: HonoVariables }>(async (c, next) => {
  if (!c.get("user")) return c.json({ message: "Unauthorized" }, 401);
  return next();
});

export const requireAdmin = createMiddleware<{ Variables: HonoVariables }>(async (c, next) => {
  const user = c.get("user");
  if (!user) return c.json({ message: "Unauthorized" }, 401);
  // Check admin role from userProfiles
  const { db } = await import("../database");
  const { userProfiles } = await import("../database/schema");
  const { eq } = await import("drizzle-orm");
  const [profile] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, user.id));
  if (!profile || profile.role !== "admin") {
    return c.json({ message: "Forbidden" }, 403);
  }
  return next();
});
