import { z } from "zod";
import { eq } from "drizzle-orm";

const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  // Validate input
  const result = registerSchema.safeParse(body);
  if (!result.success) {
    throw createError({
      statusCode: 400,
      statusMessage: result.error.issues[0]?.message ?? "Validation failed",
    });
  }

  const { email, password } = result.data;

  // Check if user already exists
  const [existingUser] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, email));

  if (existingUser) {
    throw createError({
      statusCode: 409,
      statusMessage: "User already exists",
    });
  }

  // Hash password and create user
  const passwordHash = await hashPassword(password);
  const [user] = await db
    .insert(schema.users)
    .values({
      email,
      passwordHash,
    })
    .returning();

  // Create session
  const sessionId = await createSession(user.id);
  setSessionCookie(event, sessionId);

  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
    },
  };
});
