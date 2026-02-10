<script setup lang="ts">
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

const props = defineProps<{
  country: Country | null;
}>();

const emit = defineEmits<{
  close: [];
}>();

const flagError = ref(false);

// Reset flag error when country changes
watch(
  () => props.country,
  () => {
    flagError.value = false;
  },
);

function formatNumber(num: number): string {
  if (num >= 1000000000) {
    return (num / 1000000000).toFixed(1) + " Milyar";
  }
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + " Milyon";
  }
  if (num >= 1000) {
    return new Intl.NumberFormat("tr-TR").format(num);
  }
  return num.toString();
}

function formatArea(area: number): string {
  return new Intl.NumberFormat("tr-TR").format(area) + " km²";
}

function getFlagUrl(code: string): string {
  return `https://flagcdn.com/w640/${code.toLowerCase()}.png`;
}
</script>

<template>
  <UModal :open="!!country" @close="emit('close')">
    <template #content>
      <div v-if="country" class="bg-white rounded-2xl overflow-hidden">
        <!-- Header with gradient -->
        <div
          class="bg-linear-to-r from-emerald-500 to-teal-500 p-6 relative overflow-hidden"
        >
          <div class="absolute inset-0 bg-black/5" />
          <div class="relative z-10 flex items-center gap-4">
            <span class="text-6xl">{{ country.flag }}</span>
            <div>
              <h2 class="text-2xl font-bold text-white">{{ country.name }}</h2>
              <p class="text-emerald-100 flex items-center gap-2">
                <UIcon name="i-lucide-map-pin" class="w-4 h-4" />
                {{ country.continent }}
              </p>
            </div>
          </div>
        </div>

        <!-- Content -->
        <div class="p-6 space-y-6">
          <!-- Flag Image (large, prominent) -->
          <div class="bg-slate-50 rounded-xl p-4 flex justify-center">
            <img
              v-if="!flagError"
              :src="getFlagUrl(country.code)"
              :alt="`${country.name} bayrağı`"
              class="h-32 rounded-lg shadow-md border border-slate-200 object-contain"
              @error="flagError = true"
            />
            <div
              v-else
              class="h-32 w-48 rounded-lg bg-slate-200 flex items-center justify-center text-slate-400"
            >
              <UIcon name="i-lucide-image-off" class="w-8 h-8" />
            </div>
          </div>

          <!-- Quick Facts Grid -->
          <div class="grid grid-cols-2 gap-4">
            <div class="bg-slate-50 rounded-xl p-4">
              <div class="flex items-center gap-2 text-slate-500 text-sm mb-1">
                <UIcon name="i-lucide-building-2" class="w-4 h-4" />
                Başkent
              </div>
              <div class="text-slate-800 font-semibold">
                {{ country.capital }}
              </div>
            </div>

            <div class="bg-slate-50 rounded-xl p-4">
              <div class="flex items-center gap-2 text-slate-500 text-sm mb-1">
                <UIcon name="i-lucide-coins" class="w-4 h-4" />
                Para Birimi
              </div>
              <div class="text-slate-800 font-semibold">
                {{ country.currency }}
              </div>
            </div>

            <div class="bg-slate-50 rounded-xl p-4">
              <div class="flex items-center gap-2 text-slate-500 text-sm mb-1">
                <UIcon name="i-lucide-users" class="w-4 h-4" />
                Nüfus
              </div>
              <div class="text-slate-800 font-semibold">
                {{ formatNumber(country.population) }}
              </div>
            </div>

            <div class="bg-slate-50 rounded-xl p-4">
              <div class="flex items-center gap-2 text-slate-500 text-sm mb-1">
                <UIcon name="i-lucide-maximize" class="w-4 h-4" />
                Yüz Ölçümü
              </div>
              <div class="text-slate-800 font-semibold">
                {{ formatArea(country.area) }}
              </div>
            </div>
          </div>

          <!-- Languages -->
          <div class="bg-slate-50 rounded-xl p-4">
            <div class="flex items-center gap-2 text-slate-500 text-sm mb-3">
              <UIcon name="i-lucide-languages" class="w-4 h-4" />
              Resmi Diller
            </div>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="lang in country.languages"
                :key="lang"
                class="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium"
              >
                {{ lang }}
              </span>
            </div>
          </div>

          <!-- Discovery Info -->
          <div
            v-if="country.discoveredAt"
            class="bg-linear-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4"
          >
            <div class="flex items-center gap-3">
              <div
                class="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center"
              >
                <UIcon
                  name="i-lucide-calendar-check"
                  class="w-5 h-5 text-amber-600"
                />
              </div>
              <div>
                <div class="text-amber-700 font-medium">Keşif Tarihi</div>
                <div class="text-slate-600 text-sm">
                  {{
                    new Date(country.discoveredAt).toLocaleDateString("tr-TR", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  }}
                </div>
              </div>
            </div>
          </div>

          <!-- Close Button -->
          <UButton
            block
            variant="outline"
            color="neutral"
            @click="emit('close')"
          >
            Kapat
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
