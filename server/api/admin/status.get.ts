import { eq } from "drizzle-orm";
import {
  getCountryByCode,
  getDiscoveredContinents,
  getContinentsWithProgress,
  TOTAL_COUNTRIES,
  TOTAL_CONTINENTS,
} from "../../data/countries";

// Admin status check
export default defineEventHandler(async (event) => {
  const { userId, isAdmin } = await requireAuth(event);

  if (!isAdmin) {
    return {
      isAdmin: false,
    };
  }

  // Get user's discoveries (same as regular get)
  const discoveries = await db
    .select()
    .from(schema.discoveries)
    .where(eq(schema.discoveries.userId, userId));

  // Map discoveries to country details
  const discoveredCountries = discoveries
    .map((d: { countryCode: unknown; discoveredAt: unknown }) => {
      const country = getCountryByCode(d.countryCode as string);
      return {
        ...country,
        discoveredAt: d.discoveredAt,
      };
    })
    .filter(Boolean);

  const discoveredCodes = discoveries.map(
    (d: { countryCode: unknown }) => d.countryCode,
  );
  const discoveredContinents = getDiscoveredContinents(discoveredCodes);

  const continentsWithProgress = getContinentsWithProgress(discoveredCodes);

  return {
    isAdmin: true,
    discoveries: discoveredCountries,
    stats: {
      discoveredCount: discoveries.length,
      totalCountries: TOTAL_COUNTRIES,
      discoveredContinents: discoveredContinents.length,
      totalContinents: TOTAL_CONTINENTS - 1,
      continents: discoveredContinents,
      continentsWithProgress,
    },
    // Admin always can discover
    canDiscover: true,
    nextDiscoveryAt: null,
  };
});
