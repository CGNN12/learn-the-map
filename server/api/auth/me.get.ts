import { eq } from "drizzle-orm";

export default defineEventHandler(async (event) => {
  const session = await validateSession(event);

  if (!session) {
    return {
      authenticated: false,
      user: null,
      isAdmin: false,
    };
  }

  const [user] = await db
    .select({
      id: schema.users.id,
      email: schema.users.email,
      isAdmin: schema.users.isAdmin,
    })
    .from(schema.users)
    .where(eq(schema.users.id, session.userId));

  if (!user) {
    return {
      authenticated: false,
      user: null,
      isAdmin: false,
    };
  }

  return {
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
    },
    isAdmin: user.isAdmin ?? false,
  };
});
