<script setup lang="ts">
definePageMeta({
  middleware: ["auth"],
});

const {
  stats,
  canDiscover,
  countdown,
  discovering,
  discoveries,
  loading,
  fetchDiscoveries,
  discoverCountry,
  confirmDiscovery,
  clearLastDiscovered,
} = useDiscoveries();

interface Country {
  code: string;
  name: string;
  capital: string;
  languages: string[];
  continent: string;
  population: number;
  area: number;
  currency: string;
  flag: string;
  discoveredAt?: Date;
}

const selectedCountry = ref<Country | null>(null);
const mapRef = ref<{
  zoomToCountry: (code: string) => Promise<void>;
  highlightCountry: (code: string) => Promise<void>;
  resetZoom: () => Promise<void>;
  hasCountry: (code: string) => boolean;
} | null>(null);
const isAnimating = ref(false);

onMounted(() => {
  fetchDiscoveries();
});

// Discovery animation sequence:
//  1) API call (data stored, NOT painted yet)
//  2) Reset camera to default zoom
//  3) Zoom into the country (still gray/undiscovered)
//  4) Apply color → country turns green
//  5) Flash highlight animation
//  6) Open detail modal directly (no preview bar)
//
// Steps 2-5 are best-effort (map may not have the country in its GeoJSON).
// Steps 4 and 6 MUST always happen so the user sees the result.
async function handleDiscover() {
  if (isAnimating.value) return;

  isAnimating.value = true;

  try {
    // Step 1 — API call
    const country = await discoverCountry();

    if (!country) return; // API error or no country — nothing to do

    // Check if the map can show this country (some small island nations
    // are absent from the 110m GeoJSON used for rendering)
    const mapHasCountry = mapRef.value
      ? await mapRef.value.hasCountry(country.code)
      : false;

    if (mapRef.value && mapHasCountry) {
      // Step 2 — Reset camera first (consistent starting position)
      await mapRef.value.resetZoom();
      await new Promise((resolve) => setTimeout(resolve, 200));

      // Step 3 — Zoom to the country (still undiscovered/gray)
      await mapRef.value.zoomToCountry(country.code);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }

    // Step 4 — Apply discovery (country turns green) — ALWAYS
    confirmDiscovery();

    if (mapRef.value && mapHasCountry) {
      // Step 5 — Flash highlight
      await mapRef.value.highlightCountry(country.code);
      await new Promise((resolve) => setTimeout(resolve, 400));
    } else {
      // Small delay so the user perceives the discovery
      await new Promise((resolve) => setTimeout(resolve, 600));
    }

    // Step 6 — Open the modal — ALWAYS
    selectedCountry.value = country;
  } finally {
    isAnimating.value = false;
  }
}

function handleCountryClick(country: Country) {
  selectedCountry.value = country;
}

function closeModal() {
  selectedCountry.value = null;
  clearLastDiscovered();
}
</script>

<template>
  <div class="flex h-[calc(100vh-140px)]">
    <!-- Sol Kenar Paneli -->
    <ProgressSidebar
      :stats="stats"
      :can-discover="canDiscover && !isAnimating"
      :countdown="countdown"
      :discovering="discovering || isAnimating"
      @discover="handleDiscover"
    />

    <!-- Harita Alanı -->
    <div class="flex-1 relative min-h-[500px]">
      <div
        v-if="loading"
        class="absolute inset-0 flex items-center justify-center bg-slate-100/80 z-50"
      >
        <div class="text-center">
          <div
            class="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"
          />
          <p class="text-slate-500">Keşifleriniz yükleniyor...</p>
        </div>
      </div>

      <WorldMap
        ref="mapRef"
        :discovered-countries="discoveries"
        @country-click="handleCountryClick"
      />
    </div>

    <!-- Ülke Bilgi Modalı -->
    <CountryModal :country="selectedCountry" @close="closeModal" />
  </div>
</template>
