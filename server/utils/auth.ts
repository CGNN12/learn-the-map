import { hash, verify } from "@node-rs/argon2";
import type { H3Event } from "h3";
import { eq } from "drizzle-orm";

const SESSION_COOKIE_NAME = "session";
const SESSION_EXPIRY_DAYS = 30;

// Hash password using Argon2id
export async function hashPassword(password: string): Promise<string> {
  return await hash(password, {
    algorithm: 2, // Argon2id
  });
}

// Verify password against hash
export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return await verify(passwordHash, password);
}

// Generate a secure session ID
export function generateSessionId(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

// Create a new session
export async function createSession(userId: number): Promise<string> {
  const sessionId = generateSessionId();
  const expiresAt = new Date(
    Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
  );

  await db.insert(schema.sessions).values({
    id: sessionId,
    userId,
    expiresAt,
  });

  return sessionId;
}

// Set session cookie
export function setSessionCookie(event: H3Event, sessionId: string): void {
  setCookie(event, SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60,
    path: "/",
  });
}

// Get session from cookie
export function getSessionFromCookie(event: H3Event): string | undefined {
  return getCookie(event, SESSION_COOKIE_NAME);
}

// Delete session cookie
export function deleteSessionCookie(event: H3Event): void {
  deleteCookie(event, SESSION_COOKIE_NAME);
}

// Validate session and get user
export async function validateSession(
  event: H3Event,
): Promise<{ userId: number; isAdmin: boolean } | null> {
  const sessionId = getSessionFromCookie(event);
  if (!sessionId) return null;

  const [session] = await db
    .select()
    .from(schema.sessions)
    .where(eq(schema.sessions.id, sessionId));

  if (!session) return null;

  // Check if session is expired
  if (new Date(session.expiresAt) < new Date()) {
    await db.delete(schema.sessions).where(eq(schema.sessions.id, sessionId));
    return null;
  }

  // Get user's admin status
  const [user] = await db
    .select({ isAdmin: schema.users.isAdmin })
    .from(schema.users)
    .where(eq(schema.users.id, session.userId));

  return { userId: session.userId, isAdmin: user?.isAdmin ?? false };
}

// Delete session
export async function deleteSession(event: H3Event): Promise<void> {
  const sessionId = getSessionFromCookie(event);
  if (!sessionId) return;

  await db.delete(schema.sessions).where(eq(schema.sessions.id, sessionId));
  deleteSessionCookie(event);
}

// Require authentication middleware helper
export async function requireAuth(
  event: H3Event,
): Promise<{ userId: number; isAdmin: boolean }> {
  const session = await validateSession(event);
  if (!session) {
    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized",
    });
  }
  return session;
}

// Require admin authentication
export async function requireAdmin(
  event: H3Event,
): Promise<{ userId: number; isAdmin: boolean }> {
  const session = await requireAuth(event);
  if (!session.isAdmin) {
    throw createError({
      statusCode: 403,
      statusMessage: "Forbidden - Admin access required",
    });
  }
  return session;
}
