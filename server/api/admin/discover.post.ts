import { eq } from "drizzle-orm";
import {
  getRandomUndiscoveredCountry,
  getDiscoveredContinents,
  getContinentsWithProgress,
  TOTAL_COUNTRIES,
  TOTAL_CONTINENTS,
} from "../../data/countries";

// Admin discovery - no cooldown
export default defineEventHandler(async (event) => {
  const { userId } = await requireAdmin(event);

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

  // Create discovery record (no cooldown update for admin)
  await db.insert(schema.discoveries).values({
    userId,
    countryCode: newCountry.code,
    discoveredAt: now,
  });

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
      totalContinents: TOTAL_CONTINENTS - 1,
      continents: discoveredContinents,
      continentsWithProgress,
    },
    // Admin has no cooldown, can discover immediately
    nextDiscoveryAt: null,
  };
});
