<script setup lang="ts">
interface Stats {
  discoveredCount: number;
  totalCountries: number;
  discoveredContinents: number;
  totalContinents: number;
  continents: string[];
}

const props = defineProps<{
  stats: Stats;
  canDiscover: boolean;
  countdown: string;
  discovering: boolean;
}>();

const emit = defineEmits<{
  discover: [];
}>();

const progressPercentage = computed(() => {
  return Math.round(
    (props.stats.discoveredCount / props.stats.totalCountries) * 100,
  );
});

const continentData = [
  { name: "Africa", icon: "🌍", count: 54 },
  { name: "Asia", icon: "🌏", count: 49 },
  { name: "Europe", icon: "🌍", count: 45 },
  { name: "North America", icon: "🌎", count: 23 },
  { name: "South America", icon: "🌎", count: 12 },
  { name: "Oceania", icon: "🌏", count: 14 },
];
</script>

<template>
  <aside
    class="w-80 shrink-0 bg-white/80 backdrop-blur-xl border-r border-slate-200/80 p-6 overflow-y-auto"
  >
    <!-- Progress Section -->
    <div class="space-y-6">
      <!-- Main Stats Card -->
      <div
        class="bg-linear-to-br from-white to-slate-50 rounded-2xl p-5 border border-slate-200/80 shadow-sm"
      >
        <div class="flex items-center gap-3 mb-4">
          <div
            class="w-10 h-10 rounded-xl bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-500/20"
          >
            <UIcon name="i-lucide-trophy" class="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 class="font-semibold text-slate-800">Your Progress</h3>
            <p class="text-xs text-slate-500">Keep exploring!</p>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="relative mb-4">
          <div class="h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              class="h-full bg-linear-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-1000 ease-out"
              :style="{ width: `${progressPercentage}%` }"
            />
          </div>
          <div
            class="absolute -top-1 right-0 transform translate-x-2 -translate-y-full"
          >
            <span class="text-xs font-bold text-emerald-500"
              >{{ progressPercentage }}%</span
            >
          </div>
        </div>

        <!-- Stats Grid -->
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-slate-50 rounded-xl p-3 text-center">
            <div class="text-2xl font-bold text-slate-800">
              {{ stats.discoveredCount }}
            </div>
            <div class="text-xs text-slate-500">Countries</div>
            <div class="text-xs text-slate-400">
              of {{ stats.totalCountries }}
            </div>
          </div>
          <div class="bg-slate-50 rounded-xl p-3 text-center">
            <div class="text-2xl font-bold text-slate-800">
              {{ stats.discoveredContinents }}
            </div>
            <div class="text-xs text-slate-500">Continents</div>
            <div class="text-xs text-slate-400">
              of {{ stats.totalContinents }}
            </div>
          </div>
        </div>
      </div>

      <!-- Discover Button Section -->
      <div
        class="bg-linear-to-br from-white to-slate-50 rounded-2xl p-5 border border-slate-200/80 shadow-sm"
      >
        <h3 class="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <UIcon name="i-lucide-compass" class="w-5 h-5 text-emerald-500" />
          Daily Discovery
        </h3>

        <UButton
          block
          size="lg"
          :disabled="!canDiscover || discovering"
          :loading="discovering"
          class="discover-btn"
          :class="
            canDiscover
              ? 'bg-linear-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 shadow-lg shadow-emerald-500/30'
              : 'bg-slate-300'
          "
          @click="emit('discover')"
        >
          <template v-if="!canDiscover && countdown">
            <UIcon name="i-lucide-clock" class="w-5 h-5 mr-2" />
            Next in {{ countdown }}
          </template>
          <template v-else-if="discovering"> Discovering... </template>
          <template v-else>
            <UIcon name="i-lucide-sparkles" class="w-5 h-5 mr-2" />
            Discover Country
          </template>
        </UButton>

        <p class="text-xs text-slate-500 text-center mt-3">
          <template v-if="canDiscover">
            Click to reveal a new random country!
          </template>
          <template v-else> Come back tomorrow for more discoveries </template>
        </p>
      </div>

      <!-- Continents Section -->
      <div
        class="bg-linear-to-br from-white to-slate-50 rounded-2xl p-5 border border-slate-200/80 shadow-sm"
      >
        <h3 class="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <UIcon name="i-lucide-globe" class="w-5 h-5 text-teal-500" />
          Continents
        </h3>

        <div class="space-y-2">
          <div
            v-for="continent in continentData"
            :key="continent.name"
            class="flex items-center justify-between p-2 rounded-lg transition-colors"
            :class="
              stats.continents.includes(continent.name)
                ? 'bg-emerald-50 border border-emerald-200'
                : 'bg-slate-50'
            "
          >
            <div class="flex items-center gap-2">
              <span class="text-lg">{{ continent.icon }}</span>
              <span
                class="text-sm"
                :class="
                  stats.continents.includes(continent.name)
                    ? 'text-emerald-600 font-medium'
                    : 'text-slate-500'
                "
              >
                {{ continent.name }}
              </span>
            </div>
            <UIcon
              v-if="stats.continents.includes(continent.name)"
              name="i-lucide-check-circle"
              class="w-4 h-4 text-emerald-500"
            />
            <UIcon
              v-else
              name="i-lucide-circle"
              class="w-4 h-4 text-slate-300"
            />
          </div>
        </div>
      </div>

      <!-- Discovery Tips -->
      <div
        class="bg-linear-to-br from-white to-slate-50 rounded-2xl p-5 border border-slate-200/80 shadow-sm"
      >
        <h3 class="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <UIcon name="i-lucide-lightbulb" class="w-5 h-5 text-amber-500" />
          Discovery Tips
        </h3>

        <div class="space-y-3 text-sm text-slate-600">
          <div class="flex items-start gap-2">
            <UIcon
              name="i-lucide-sparkles"
              class="w-4 h-4 text-amber-500 mt-0.5"
            />
            <p>Discover one country per day</p>
          </div>
          <div class="flex items-start gap-2">
            <UIcon
              name="i-lucide-mouse-pointer-click"
              class="w-4 h-4 text-amber-500 mt-0.5"
            />
            <p>Click on discovered countries to learn more</p>
          </div>
          <div class="flex items-start gap-2">
            <UIcon
              name="i-lucide-award"
              class="w-4 h-4 text-amber-500 mt-0.5"
            />
            <p>
              Explore all {{ stats.totalCountries }} countries to complete your
              journey
            </p>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.discover-btn {
  transition: all 0.3s ease;
}

.discover-btn:not(:disabled):hover {
  transform: translateY(-2px);
}
</style>
