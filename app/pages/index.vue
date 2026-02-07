<script setup lang="ts">
import WorldMap from "~/components/WorldMap.vue";

definePageMeta({
  middleware: ["auth"],
});

const {
  stats,
  canDiscover,
  countdown,
  discovering,
  lastDiscoveredCountry,
  discoveries,
  loading,
  fetchDiscoveries,
  discoverCountry,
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

onMounted(() => {
  fetchDiscoveries();
});

// Animation sequence for country discovery
async function handleDiscover() {
  if (isAnimating.value) return;

  isAnimating.value = true;
  showDiscoveryOverlay.value = false;

  try {
    // Step 1: Trigger the discovery API call
    const country = await discoverCountry();

    if (country && mapRef.value) {
      // Step 2: Zoom to the country (wait for animation to complete)
      await mapRef.value.zoomToCountry(country.code);

      // Step 3: Small delay, then highlight the country with color change
      await new Promise((resolve) => setTimeout(resolve, 300));
      await mapRef.value.highlightCountry(country.code);

      // Step 4: Show the discovery overlay after animations
      await new Promise((resolve) => setTimeout(resolve, 500));
      showDiscoveryOverlay.value = true;

      // Step 5: After a brief moment, open the modal
      await new Promise((resolve) => setTimeout(resolve, 1500));
      selectedCountry.value = country;
      showDiscoveryOverlay.value = false;
    }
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

function openCountryDetails() {
  if (lastDiscoveredCountry.value) {
    selectedCountry.value = lastDiscoveredCountry.value;
    showDiscoveryOverlay.value = false;
  }
}
</script>

<template>
  <div class="flex h-[calc(100vh-140px)]">
    <!-- Left Sidebar -->
    <ProgressSidebar
      :stats="stats"
      :can-discover="canDiscover && !isAnimating"
      :countdown="countdown"
      :discovering="discovering || isAnimating"
      @discover="handleDiscover"
    />

    <!-- Map Container -->
    <div class="flex-1 relative min-h-[500px]">
      <div
        v-if="loading"
        class="absolute inset-0 flex items-center justify-center bg-slate-100/80 z-50"
      >
        <div class="text-center">
          <div
            class="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"
          />
          <p class="text-slate-500">Loading your discoveries...</p>
        </div>
      </div>

      <WorldMap
        ref="mapRef"
        :discovered-countries="discoveries"
        @country-click="handleCountryClick"
      />

      <!-- Newly Discovered Overlay (shows after animation sequence) -->
      <Transition name="fade">
        <div
          v-if="showDiscoveryOverlay && lastDiscoveredCountry"
          class="absolute top-6 left-1/2 transform -translate-x-1/2 z-1000"
        >
          <div
            class="bg-linear-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-4 rounded-2xl shadow-2xl shadow-emerald-500/30 flex items-center gap-4 animate-bounce-subtle cursor-pointer transform hover:scale-105 transition-transform"
            @click="openCountryDetails"
          >
            <div
              class="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center"
            >
              <span class="text-4xl">{{ lastDiscoveredCountry.flag }}</span>
            </div>
            <div>
              <p class="text-emerald-100 text-sm font-medium">
                🎉 New Discovery!
              </p>
              <p class="font-bold text-xl">{{ lastDiscoveredCountry.name }}</p>
              <p class="text-sm text-emerald-100">Click to learn more!</p>
            </div>
            <UIcon name="i-lucide-chevron-right" class="w-6 h-6 ml-2" />
          </div>
        </div>
      </Transition>

      <!-- Animation overlay during discovery -->
      <Transition name="fade">
        <div
          v-if="isAnimating && !showDiscoveryOverlay"
          class="absolute top-6 left-1/2 transform -translate-x-1/2 z-1000"
        >
          <div
            class="bg-white/95 backdrop-blur-sm text-slate-700 px-6 py-3 rounded-xl shadow-lg flex items-center gap-3"
          >
            <div
              class="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"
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
