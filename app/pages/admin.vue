<script setup lang="ts">
import WorldMap from "~/components/WorldMap.vue";

definePageMeta({
  middleware: ["auth"],
});

const { isAdmin } = useAuth();

const {
  stats,
  discovering,
  lastDiscoveredCountry,
  discoveries,
  loading,
  fetchDiscoveries,
  discoverCountry,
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
const mapRef = ref<InstanceType<typeof WorldMap> | null>(null);
const isAnimating = ref(false);
const showDiscoveryOverlay = ref(false);
const isResetting = ref(false);

onMounted(async () => {
  await fetchDiscoveries();

  // Redirect non-admin users
  if (!isAdmin.value) {
    await navigateTo("/");
  }
});

// Watch for admin status changes
watch(isAdmin, (newVal) => {
  if (!newVal) {
    navigateTo("/");
  }
});

async function handleDiscover() {
  if (isAnimating.value) return;

  isAnimating.value = true;
  showDiscoveryOverlay.value = false;

  try {
    const country = await discoverCountry();

    if (country && mapRef.value) {
      await mapRef.value.zoomToCountry(country.code);
      await new Promise((resolve) => setTimeout(resolve, 300));
      await mapRef.value.highlightCountry(country.code);
      await new Promise((resolve) => setTimeout(resolve, 500));
      showDiscoveryOverlay.value = true;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      selectedCountry.value = country;
      showDiscoveryOverlay.value = false;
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
    // Refresh the page to get updated data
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

function openCountryDetails() {
  if (lastDiscoveredCountry.value) {
    selectedCountry.value = lastDiscoveredCountry.value;
    showDiscoveryOverlay.value = false;
  }
}
</script>

<template>
  <div class="flex h-[calc(100vh-140px)]">
    <!-- Admin Sidebar -->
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
              <h3 class="font-bold text-amber-500">Admin Panel</h3>
              <p class="text-xs text-amber-400/70">Testing mode enabled</p>
            </div>
          </div>
        </div>

        <!-- Stats Card -->
        <div
          class="bg-linear-gradient-to-br from-slate-800/80 to-slate-900/80 rounded-2xl p-5 border border-slate-700/50 shadow-xl"
        >
          <div class="flex items-center gap-3 mb-4">
            <div
              class="w-10 h-10 rounded-xl bg-linear-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center"
            >
              <UIcon name="i-lucide-trophy" class="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 class="font-semibold text-white">Progress</h3>
              <p class="text-xs text-slate-400">Admin view</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="bg-slate-800/50 rounded-xl p-3 text-center">
              <div class="text-2xl font-bold text-white">
                {{ stats.discoveredCount }}
              </div>
              <div class="text-xs text-slate-400">Countries</div>
              <div class="text-xs text-slate-500">
                of {{ stats.totalCountries }}
              </div>
            </div>
            <div class="bg-slate-800/50 rounded-xl p-3 text-center">
              <div class="text-2xl font-bold text-white">
                {{ stats.discoveredContinents }}
              </div>
              <div class="text-xs text-slate-400">Continents</div>
              <div class="text-xs text-slate-500">
                of {{ stats.totalContinents }}
              </div>
            </div>
          </div>
        </div>

        <!-- Admin Actions -->
        <div
          class="bg-linear-gradient-to-br from-slate-800/80 to-slate-900/80 rounded-2xl p-5 border border-slate-700/50 shadow-xl space-y-4"
        >
          <h3 class="font-semibold text-white flex items-center gap-2">
            <UIcon name="i-lucide-settings" class="w-5 h-5 text-amber-400" />
            Admin Actions
          </h3>

          <!-- Unlimited Discovery Button -->
          <UButton
            block
            size="lg"
            :disabled="discovering || isAnimating"
            :loading="discovering || isAnimating"
            class="bg-linear-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 shadow-lg shadow-emerald-500/30"
            @click="handleDiscover"
          >
            <template v-if="discovering || isAnimating">
              Discovering...
            </template>
            <template v-else>
              <UIcon name="i-lucide-sparkles" class="w-5 h-5 mr-2" />
              Discover (No Cooldown)
            </template>
          </UButton>

          <p class="text-xs text-emerald-400 text-center">
            ✨ Unlimited discoveries enabled
          </p>

          <!-- Reset Button -->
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
            Reset All Discoveries
          </UButton>

          <p class="text-xs text-slate-500 text-center">
            Clears all discovered countries for testing
          </p>
        </div>

        <!-- Back to Regular View -->
        <NuxtLink to="/">
          <UButton block variant="outline" color="neutral">
            <UIcon name="i-lucide-arrow-left" class="w-4 h-4 mr-2" />
            Back to Regular View
          </UButton>
        </NuxtLink>
      </div>
    </aside>

    <!-- Map Container -->
    <div class="flex-1 relative min-h-[500px]">
      <div
        v-if="loading"
        class="absolute inset-0 flex items-center justify-center bg-slate-100/80 z-50"
      >
        <div class="text-center">
          <div
            class="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"
          />
          <p class="text-slate-500">Loading admin panel...</p>
        </div>
      </div>

      <WorldMap
        ref="mapRef"
        :discovered-countries="discoveries"
        @country-click="handleCountryClick"
      />

      <!-- Discovery Overlay -->
      <Transition name="fade">
        <div
          v-if="showDiscoveryOverlay && lastDiscoveredCountry"
          class="absolute top-6 left-1/2 transform -translate-x-1/2 z-1000"
        >
          <div
            class="bg-linear-gradient-to-r from-amber-500 to-orange-500 text-white px-6 py-4 rounded-2xl shadow-2xl shadow-amber-500/30 flex items-center gap-4 animate-bounce-subtle cursor-pointer transform hover:scale-105 transition-transform"
            @click="openCountryDetails"
          >
            <div
              class="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center"
            >
              <span class="text-4xl">{{ lastDiscoveredCountry.flag }}</span>
            </div>
            <div>
              <p class="text-amber-100 text-sm font-medium">
                🎉 Admin Discovery!
              </p>
              <p class="font-bold text-xl">{{ lastDiscoveredCountry.name }}</p>
              <p class="text-sm text-amber-100">Click to learn more!</p>
            </div>
            <UIcon name="i-lucide-chevron-right" class="w-6 h-6 ml-2" />
          </div>
        </div>
      </Transition>

      <!-- Animating overlay -->
      <Transition name="fade">
        <div
          v-if="isAnimating && !showDiscoveryOverlay"
          class="absolute top-6 left-1/2 transform -translate-x-1/2 z-1000"
        >
          <div
            class="bg-white/95 backdrop-blur-sm text-slate-700 px-6 py-3 rounded-xl shadow-lg flex items-center gap-3"
          >
            <div
              class="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"
            />
            <span class="font-medium">Discovering new country...</span>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Country Modal -->
    <CountryModal :country="selectedCountry" @close="closeModal" />
  </div>
</template>

<style>
.fade-enter-active,
.fade-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -20px);
}

@keyframes bounce-subtle {
  0%,
  100% {
    transform: translateY(0) translateX(-50%);
  }
  50% {
    transform: translateY(-5px) translateX(-50%);
  }
}

.animate-bounce-subtle {
  animation: bounce-subtle 2s ease-in-out infinite;
}
</style>
