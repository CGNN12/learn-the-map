import { eq } from "drizzle-orm";
import {
  getRandomUndiscoveredCountry,
  getDiscoveredContinents,
  getContinentsWithProgress,
  TOTAL_COUNTRIES,
  TOTAL_CONTINENTS,
} from "../../data/countries";

const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

export default defineEventHandler(async (event) => {
  const { userId } = await requireAuth(event);

  // Get user's last discovery time
  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, userId));

  // Check cooldown
  if (user.lastDiscoveryAt) {
    const timeSinceLastDiscovery =
      new Date().getTime() - new Date(user.lastDiscoveryAt).getTime();
    if (timeSinceLastDiscovery < COOLDOWN_MS) {
      const timeRemaining = COOLDOWN_MS - timeSinceLastDiscovery;
      const nextDiscoveryAt = new Date(
        new Date(user.lastDiscoveryAt).getTime() + COOLDOWN_MS,
      );

      throw createError({
        statusCode: 429,
        statusMessage: "Cooldown active",
        data: {
          timeRemaining,
          nextDiscoveryAt,
        },
      });
    }
  }

  // Get already discovered countries
  const existingDiscoveries = await db
    .select()
    .from(schema.discoveries)
    .where(eq(schema.discoveries.userId, userId));

  const discoveredCodes = existingDiscoveries.map(
    (d: { countryCode: unknown }) => d.countryCode,
  );

  // Get a random undiscovered country
  const newCountry = getRandomUndiscoveredCountry(discoveredCodes);

  if (!newCountry) {
    throw createError({
      statusCode: 400,
      statusMessage: "All countries have been discovered!",
    });
  }

  const now = new Date();

  // Create discovery record
  await db.insert(schema.discoveries).values({
    userId,
    countryCode: newCountry.code,
    discoveredAt: now,
  });

  // Update user's last discovery time
  await db
    .update(schema.users)
    .set({ lastDiscoveryAt: now })
    .where(eq(schema.users.id, userId));

  // Get updated stats
  const updatedDiscoveredCodes = [...discoveredCodes, newCountry.code];
  const discoveredContinents = getDiscoveredContinents(updatedDiscoveredCodes);
  const continentsWithProgress = getContinentsWithProgress(
    updatedDiscoveredCodes,
  );

  return {
    success: true,
    country: {
      ...newCountry,
      discoveredAt: now,
    },
    stats: {
      discoveredCount: updatedDiscoveredCodes.length,
      totalCountries: TOTAL_COUNTRIES,
      discoveredContinents: discoveredContinents.length,
      totalContinents: TOTAL_CONTINENTS - 1, // Exclude Antarctica
      continents: discoveredContinents,
      continentsWithProgress,
    },
    nextDiscoveryAt: new Date(now.getTime() + COOLDOWN_MS),
  };
});
