<script setup lang="ts">
const { authenticated, isAdmin, loading, fetchUser } = useAuth();

onMounted(() => {
  fetchUser();
});

const title = "Haritayı Öğren";
const description =
  "Her gün bir ülke keşfet. Dünyayı oyunlaştırılmış bir coğrafya öğrenme uygulamasıyla tanı.";

useHead({
  meta: [{ name: "viewport", content: "width=device-width, initial-scale=1" }],
  link: [
    { rel: "icon", href: "/favicon.ico" },
    { rel: "preconnect", href: "https://fonts.googleapis.com" },
    { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
    {
      rel: "stylesheet",
      href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap",
    },
  ],
  htmlAttrs: {
    lang: "tr",
  },
});

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  twitterCard: "summary_large_image",
});
</script>

<template>
  <UApp>
    <div
      class="min-h-screen bg-linear-to-br from-slate-50 via-slate-100 to-slate-50"
    >
      <UHeader
        class="border-b border-slate-200/80 backdrop-blur-lg bg-white/80"
      >
        <template #left>
          <NuxtLink to="/" class="flex items-center gap-3 group">
            <div
              class="w-10 h-10 rounded-xl bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-all duration-300"
            >
              <UIcon name="i-lucide-globe-2" class="w-6 h-6 text-white" />
            </div>
            <span
              class="font-bold text-xl bg-linear-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent"
            >
              Haritayı Öğren
            </span>
          </NuxtLink>
        </template>

        <template #right>
          <div v-if="!loading" class="flex items-center gap-3">
            <template v-if="authenticated">
              <NuxtLink to="/">
                <UButton color="neutral" variant="ghost">
                  <UIcon name="i-lucide-map" class="w-4 h-4 mr-2" />
                  Harita
                </UButton>
              </NuxtLink>

              <!-- Admin Link -->
              <NuxtLink v-if="isAdmin" to="/admin">
                <UButton color="warning" variant="soft">
                  <UIcon name="i-lucide-shield" class="w-4 h-4 mr-2" />
                  Yönetici
                </UButton>
              </NuxtLink>

              <UserMenu />
            </template>

            <template v-else>
              <NuxtLink to="/login">
                <UButton variant="ghost" color="neutral">Giriş Yap</UButton>
              </NuxtLink>
              <NuxtLink to="/register">
                <UButton
                  color="primary"
                  class="bg-linear-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400"
                >
                  Başla
                </UButton>
              </NuxtLink>
            </template>
          </div>
          <div v-else class="flex items-center gap-3">
            <UColorModeButton />
            <div class="w-20 h-8 bg-slate-200 rounded animate-pulse" />
          </div>
        </template>
      </UHeader>

      <UMain class="min-h-[calc(100vh-140px)]">
        <NuxtPage />
      </UMain>

      <UFooter class="border-t border-slate-200/80 bg-white/50">
        <template #left>
          <p class="text-sm text-slate-500">
            © {{ new Date().getFullYear() }} Haritayı Öğren • Nuxt ile
            <UIcon
              name="i-lucide-heart"
              class="w-3 h-3 inline text-red-400 mx-1"
            />
            yapıldı
          </p>
        </template>

        <template #right>
          <div class="flex items-center gap-4">
            <span class="text-xs text-slate-400">Keşfedilecek 195 Ülke</span>
          </div>
        </template>
      </UFooter>
    </div>
  </UApp>
</template>

<style>
body {
  font-family: "Inter", system-ui, sans-serif;
}
</style>
