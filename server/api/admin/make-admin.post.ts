import { eq } from "drizzle-orm";

// TEMPORARY: Make current user an admin
// Remove this file after initial setup!
export default defineEventHandler(async (event) => {
  const { userId } = await requireAuth(event);

  // Update user to be admin
  await db
    .update(schema.users)
    .set({ isAdmin: true })
    .where(eq(schema.users.id, userId));

  return {
    success: true,
    message:
      "You are now an admin! Please delete this file: server/api/admin/make-admin.post.ts",
  };
});
