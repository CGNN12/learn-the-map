import { eq } from "drizzle-orm";
import {
  getCountryByCode,
  getDiscoveredContinents,
  getContinentsWithProgress,
  TOTAL_COUNTRIES,
  TOTAL_CONTINENTS,
} from "../../data/countries";

export default defineEventHandler(async (event) => {
  const { userId } = await requireAuth(event);

  // Get user's discoveries
  const discoveries = await db
    .select()
    .from(schema.discoveries)
    .where(eq(schema.discoveries.userId, userId));

  // Get user's last discovery time
  const [user] = await db
    .select({
      lastDiscoveryAt: schema.users.lastDiscoveryAt,
    })
    .from(schema.users)
    .where(eq(schema.users.id, userId));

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

  // Calculate if user can discover today
  const canDiscover =
    !user.lastDiscoveryAt ||
    new Date().getTime() - new Date(user.lastDiscoveryAt).getTime() >=
      24 * 60 * 60 * 1000;

  // Calculate time until next discovery
  let nextDiscoveryAt = null;
  if (user.lastDiscoveryAt && !canDiscover) {
    nextDiscoveryAt = new Date(
      new Date(user.lastDiscoveryAt).getTime() + 24 * 60 * 60 * 1000,
    );
  }

  const continentsWithProgress = getContinentsWithProgress(discoveredCodes);

  return {
    discoveries: discoveredCountries,
    stats: {
      discoveredCount: discoveries.length,
      totalCountries: TOTAL_COUNTRIES,
      discoveredContinents: discoveredContinents.length,
      totalContinents: TOTAL_CONTINENTS - 1, // Exclude Antarctica
      continents: discoveredContinents,
      continentsWithProgress,
    },
    canDiscover,
    nextDiscoveryAt,
    lastDiscoveryAt: user.lastDiscoveryAt,
  };
});
