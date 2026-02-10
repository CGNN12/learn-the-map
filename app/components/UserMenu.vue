<script setup lang="ts">
const { user, logout } = useAuth();

async function handleLogout() {
  await logout();
}
</script>

<template>
  <UDropdownMenu
    :items="[
      [
        {
          label: 'Profil',
          icon: 'i-lucide-user',
          disabled: true,
        },
      ],
      [
        {
          label: 'Çıkış Yap',
          icon: 'i-lucide-log-out',
          onSelect: handleLogout,
        },
      ],
    ]"
  >
    <UButton color="neutral" variant="ghost" class="flex items-center gap-2">
      <div
        class="w-8 h-8 rounded-full bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-semibold text-sm"
      >
        {{ user?.email?.[0]?.toUpperCase() || "U" }}
      </div>
      <span class="hidden sm:inline text-sm text-slate-600">{{
        user?.email?.split("@")[0]
      }}</span>
      <UIcon name="i-lucide-chevron-down" class="w-4 h-4 text-slate-500" />
    </UButton>
  </UDropdownMenu>
</template>
