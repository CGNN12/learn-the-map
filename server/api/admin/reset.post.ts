import { eq } from "drizzle-orm";

// Admin reset - clear all discoveries for the admin user
export default defineEventHandler(async (event) => {
  const { userId } = await requireAdmin(event);

  // Delete all discoveries for this user
  await db
    .delete(schema.discoveries)
    .where(eq(schema.discoveries.userId, userId));

  // Reset last discovery time
  await db
    .update(schema.users)
    .set({ lastDiscoveryAt: null })
    .where(eq(schema.users.id, userId));

  return {
    success: true,
    message: "All discoveries have been reset",
  };
});
