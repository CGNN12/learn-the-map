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

interface Stats {
  discoveredCount: number;
  totalCountries: number;
  discoveredContinents: number;
  totalContinents: number;
  continents: string[];
  continentsWithProgress: string[];
}

interface DiscoveryState {
  discoveries: Country[];
  stats: Stats;
  canDiscover: boolean;
  nextDiscoveryAt: Date | null;
  loading: boolean;
  discovering: boolean;
  lastDiscoveredCountry: Country | null;
  isAdminMode: boolean;
}

interface PendingDiscovery {
  country: Country;
  stats: Stats;
  nextDiscoveryAt: string | null;
}

export function useDiscoveries() {
  const state = useState<DiscoveryState>("discoveries", () => ({
    discoveries: [],
    stats: {
      discoveredCount: 0,
      totalCountries: 195,
      discoveredContinents: 0,
      totalContinents: 6,
      continents: [],
      continentsWithProgress: [],
    },
    canDiscover: true,
    nextDiscoveryAt: null,
    loading: true,
    discovering: false,
    lastDiscoveredCountry: null,
    isAdminMode: false,
  }));

  const { isAdmin } = useAuth();
  const toast = useToast();

  // Pending discovery data (not yet applied to UI)
  const pendingDiscoveryData = ref<PendingDiscovery | null>(null);

  // Countdown timer
  const countdown = ref("");
  let countdownInterval: ReturnType<typeof setInterval> | null = null;

  function updateCountdown() {
    if (!state.value.nextDiscoveryAt) {
      countdown.value = "";
      return;
    }

    const now = new Date().getTime();
    const target = new Date(state.value.nextDiscoveryAt).getTime();
    const diff = target - now;

    if (diff <= 0) {
      countdown.value = "";
      state.value.canDiscover = true;
      state.value.nextDiscoveryAt = null;
      if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
      return;
    }

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    countdown.value = `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }

  function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);
    updateCountdown();
    countdownInterval = setInterval(updateCountdown, 1000);
  }

  async function fetchDiscoveries() {
    state.value.loading = true;
    try {
      if (isAdmin.value) {
        const adminData = await $fetch<{
          isAdmin: boolean;
          discoveries: Country[];
          stats: Stats;
          canDiscover: boolean;
          nextDiscoveryAt: string | null;
        }>("/api/admin/status");

        if (adminData.isAdmin) {
          state.value.isAdminMode = true;
          state.value.discoveries = adminData.discoveries;
          state.value.stats = adminData.stats;
          state.value.canDiscover = true;
          state.value.nextDiscoveryAt = null;
          return;
        }
      }

      const data = await $fetch<{
        discoveries: Country[];
        stats: Stats;
        canDiscover: boolean;
        nextDiscoveryAt: string | null;
      }>("/api/discoveries");

      state.value.discoveries = data.discoveries;
      state.value.stats = data.stats;
      state.value.canDiscover = data.canDiscover;
      state.value.nextDiscoveryAt = data.nextDiscoveryAt
        ? new Date(data.nextDiscoveryAt)
        : null;
      state.value.isAdminMode = false;

      if (!data.canDiscover && data.nextDiscoveryAt) {
        startCountdown();
      }
    } catch {
      // Handle error silently
    } finally {
      state.value.loading = false;
    }
  }

  async function discoverCountry() {
    if (!state.value.canDiscover || state.value.discovering) return null;

    state.value.discovering = true;
    try {
      const endpoint = state.value.isAdminMode
        ? "/api/admin/discover"
        : "/api/discoveries/discover";

      const data = await $fetch<{
        success: boolean;
        country: Country;
        stats: Stats;
        nextDiscoveryAt: string | null;
      }>(endpoint, { method: "POST" });

      // Store pending data — don't apply to UI yet
      pendingDiscoveryData.value = {
        country: data.country,
        stats: data.stats,
        nextDiscoveryAt: data.nextDiscoveryAt,
      };

      state.value.lastDiscoveredCountry = data.country;

      // Handle cooldown immediately so button is disabled
      if (state.value.isAdminMode) {
        state.value.canDiscover = true;
        state.value.nextDiscoveryAt = null;
      } else {
        state.value.canDiscover = false;
        state.value.nextDiscoveryAt = data.nextDiscoveryAt
          ? new Date(data.nextDiscoveryAt)
          : null;
        if (data.nextDiscoveryAt) {
          startCountdown();
        }
      }

      // No toast notification — go straight to animation

      return data.country;
    } catch (error: unknown) {
      const err = error as { statusCode?: number; data?: { message?: string } };
      if (err.statusCode === 429) {
        toast.add({
          title: "Bekleme Süresi Aktif",
          description: "Başka bir ülke keşfetmeden önce lütfen bekleyin",
          color: "warning",
        });
      } else {
        toast.add({
          title: "Keşif Başarısız",
          description: err.data?.message || "Ülke keşfedilemedi",
          color: "error",
        });
      }
      return null;
    } finally {
      state.value.discovering = false;
    }
  }

  // Apply pending discovery to UI (called after zoom animation)
  function confirmDiscovery() {
    if (!pendingDiscoveryData.value) return;
    const { country, stats } = pendingDiscoveryData.value;
    if (!state.value.discoveries.find((c) => c.code === country.code)) {
      state.value.discoveries.push(country);
    }
    state.value.stats = stats;
    pendingDiscoveryData.value = null;
  }

  async function resetDiscoveries() {
    if (!state.value.isAdminMode) return false;

    try {
      await $fetch("/api/admin/reset", { method: "POST" });

      state.value.discoveries = [];
      state.value.stats = {
        discoveredCount: 0,
        totalCountries: 195,
        discoveredContinents: 0,
        totalContinents: 6,
        continents: [],
        continentsWithProgress: [],
      };
      state.value.lastDiscoveredCountry = null;

      toast.add({
        title: "Keşifler Sıfırlandı",
        description: "Tüm keşifleriniz temizlendi",
        color: "neutral",
      });

      return true;
    } catch {
      toast.add({
        title: "Sıfırlama Başarısız",
        description: "Keşifler sıfırlanamadı",
        color: "error",
      });
      return false;
    }
  }

  function clearLastDiscovered() {
    state.value.lastDiscoveredCountry = null;
  }

  onUnmounted(() => {
    if (countdownInterval) clearInterval(countdownInterval);
  });

  return {
    discoveries: computed(() => state.value.discoveries),
    stats: computed(() => state.value.stats),
    canDiscover: computed(() => state.value.canDiscover),
    nextDiscoveryAt: computed(() => state.value.nextDiscoveryAt),
    loading: computed(() => state.value.loading),
    discovering: computed(() => state.value.discovering),
    lastDiscoveredCountry: computed(() => state.value.lastDiscoveredCountry),
    isAdminMode: computed(() => state.value.isAdminMode),
    countdown,
    fetchDiscoveries,
    discoverCountry,
    confirmDiscovery,
    resetDiscoveries,
    clearLastDiscovered,
  };
}
