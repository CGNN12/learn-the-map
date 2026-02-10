<script setup lang="ts">
definePageMeta({
  middleware: ["auth"],
});

const { isAdmin } = useAuth();

const {
  stats,
  discovering,
  discoveries,
  loading,
  fetchDiscoveries,
  discoverCountry,
  confirmDiscovery,
  resetDiscoveries,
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
} | null>(null);
const isAnimating = ref(false);
const isResetting = ref(false);

onMounted(async () => {
  await fetchDiscoveries();
  if (!isAdmin.value) {
    await navigateTo("/");
  }
});

watch(isAdmin, (newVal) => {
  if (!newVal) {
    navigateTo("/");
  }
});

// Same animation sequence as index.vue
async function handleDiscover() {
  if (isAnimating.value) return;

  isAnimating.value = true;

  try {
    const country = await discoverCountry();

    if (country && mapRef.value) {
      // Reset camera first
      await mapRef.value.resetZoom();
      await new Promise((resolve) => setTimeout(resolve, 200));

      // Zoom to country (still gray)
      await mapRef.value.zoomToCountry(country.code);

      // Apply color change
      await new Promise((resolve) => setTimeout(resolve, 200));
      confirmDiscovery();

      // Highlight flash
      await mapRef.value.highlightCountry(country.code);

      // Open modal directly
      await new Promise((resolve) => setTimeout(resolve, 400));
      selectedCountry.value = country;
    }
  } finally {
    isAnimating.value = false;
  }
}

async function handleReset() {
  if (isResetting.value) return;

  isResetting.value = true;
  try {
    await resetDiscoveries();
    await fetchDiscoveries();
  } finally {
    isResetting.value = false;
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
    <!-- Yönetici Kenar Paneli -->
    <aside
      class="w-80 shrink-0 bg-amber-500/5 backdrop-blur-xl border-r border-amber-500/20 p-6 overflow-y-auto"
    >
      <div class="space-y-6">
        <!-- Admin Badge -->
        <div
          class="bg-linear-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-2xl p-5"
        >
          <div class="flex items-center gap-3 mb-2">
            <div
              class="w-10 h-10 rounded-xl bg-linear-to-br from-amber-400 to-orange-500 flex items-center justify-center"
            >
              <UIcon name="i-lucide-shield" class="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 class="font-bold text-amber-500">Yönetici Paneli</h3>
              <p class="text-xs text-amber-400/70">Test modu aktif</p>
            </div>
          </div>
        </div>

        <!-- Stats Card -->
        <div
          class="bg-linear-to-br from-slate-800/80 to-slate-900/80 rounded-2xl p-5 border border-slate-700/50 shadow-xl"
        >
          <div class="flex items-center gap-3 mb-4">
            <div
              class="w-10 h-10 rounded-xl bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center"
            >
              <UIcon name="i-lucide-trophy" class="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 class="font-semibold text-white">İlerleme</h3>
              <p class="text-xs text-slate-400">Yönetici görünümü</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="bg-slate-800/50 rounded-xl p-3 text-center">
              <div class="text-2xl font-bold text-white">
                {{ stats.discoveredCount }}
              </div>
              <div class="text-xs text-slate-400">Ülke</div>
              <div class="text-xs text-slate-500">
                / {{ stats.totalCountries }}
              </div>
            </div>
            <div class="bg-slate-800/50 rounded-xl p-3 text-center">
              <div class="text-2xl font-bold text-white">
                {{ stats.discoveredContinents }}
              </div>
              <div class="text-xs text-slate-400">Kıta</div>
              <div class="text-xs text-slate-500">
                / {{ stats.totalContinents }}
              </div>
            </div>
          </div>
        </div>

        <!-- Admin Actions -->
        <div
          class="bg-linear-to-br from-slate-800/80 to-slate-900/80 rounded-2xl p-5 border border-slate-700/50 shadow-xl space-y-4"
        >
          <h3 class="font-semibold text-white flex items-center gap-2">
            <UIcon name="i-lucide-settings" class="w-5 h-5 text-amber-400" />
            Yönetici İşlemleri
          </h3>

          <UButton
            block
            size="lg"
            :disabled="discovering || isAnimating"
            :loading="discovering || isAnimating"
            class="bg-linear-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 shadow-lg shadow-emerald-500/30"
            @click="handleDiscover"
          >
            <template v-if="discovering || isAnimating">
              Keşfediliyor...
            </template>
            <template v-else>
              <UIcon name="i-lucide-sparkles" class="w-5 h-5 mr-2" />
              Keşfet (Bekleme Yok)
            </template>
          </UButton>

          <p class="text-xs text-emerald-400 text-center">
            ✨ Sınırsız keşif aktif
          </p>

          <UButton
            block
            size="lg"
            color="error"
            variant="soft"
            :disabled="isResetting || stats.discoveredCount === 0"
            :loading="isResetting"
            @click="handleReset"
          >
            <UIcon name="i-lucide-rotate-ccw" class="w-5 h-5 mr-2" />
            Tüm Keşifleri Sıfırla
          </UButton>

          <p class="text-xs text-slate-500 text-center">
            Test için tüm keşfedilen ülkeleri temizler
          </p>
        </div>

        <!-- Back to Regular View -->
        <NuxtLink to="/">
          <UButton block variant="outline" color="neutral">
            <UIcon name="i-lucide-arrow-left" class="w-4 h-4 mr-2" />
            Normal Görünüme Dön
          </UButton>
        </NuxtLink>
      </div>
    </aside>

    <!-- Harita Alanı -->
    <div class="flex-1 relative min-h-[500px]">
      <div
        v-if="loading"
        class="absolute inset-0 flex items-center justify-center bg-slate-100/80 z-50"
      >
        <div class="text-center">
          <div
            class="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"
          />
          <p class="text-slate-500">Yönetici paneli yükleniyor...</p>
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
