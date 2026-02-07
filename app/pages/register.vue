<script setup lang="ts">
definePageMeta({
  layout: false,
});

const { register, authenticated, loading } = useAuth();
const router = useRouter();

const form = reactive({
  email: "",
  password: "",
  confirmPassword: "",
});

const isSubmitting = ref(false);
const error = ref("");

// Redirect if already authenticated
watch(
  [authenticated, loading],
  ([isAuth, isLoading]) => {
    if (!isLoading && isAuth) {
      router.push("/");
    }
  },
  { immediate: true },
);

async function handleSubmit() {
  if (isSubmitting.value) return;

  error.value = "";

  // Validate passwords match
  if (form.password !== form.confirmPassword) {
    error.value = "Passwords do not match";
    return;
  }

  // Validate password length
  if (form.password.length < 8) {
    error.value = "Password must be at least 8 characters";
    return;
  }

  isSubmitting.value = true;
  const result = await register(form.email, form.password);
  isSubmitting.value = false;

  if (result.success) {
    router.push("/");
  }
}
</script>

<template>
  <div
    class="min-h-screen bg-linear-to-br from-slate-50 via-slate-100 to-slate-50 flex items-center justify-center p-4"
  >
    <!-- Background decoration -->
    <div class="absolute inset-0 overflow-hidden pointer-events-none">
      <div
        class="absolute -top-40 -left-40 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl"
      />
      <div
        class="absolute -bottom-40 -right-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl"
      />
    </div>

    <div class="w-full max-w-md relative z-10">
      <!-- Logo -->
      <div class="text-center mb-8">
        <NuxtLink to="/" class="inline-flex items-center gap-3 group">
          <div
            class="w-14 h-14 rounded-2xl bg-linear-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30"
          >
            <UIcon name="i-lucide-globe-2" class="w-8 h-8 text-white" />
          </div>
        </NuxtLink>
        <h1
          class="mt-4 text-3xl font-bold bg-linear-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent"
        >
          Start Your Journey
        </h1>
        <p class="mt-2 text-slate-500">
          Create an account to explore the world
        </p>
      </div>

      <!-- Register Card -->
      <div
        class="bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-2xl p-8 shadow-xl"
      >
        <form class="space-y-5" @submit.prevent="handleSubmit">
          <!-- Error Alert -->
          <div
            v-if="error"
            class="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm flex items-center gap-2"
          >
            <UIcon name="i-lucide-alert-circle" class="w-5 h-5" />
            {{ error }}
          </div>

          <UFormField label="Email" name="email">
            <UInput
              v-model="form.email"
              type="email"
              placeholder="you@example.com"
              size="lg"
              icon="i-lucide-mail"
              required
              class="w-full"
            />
          </UFormField>

          <UFormField label="Password" name="password">
            <UInput
              v-model="form.password"
              type="password"
              placeholder="At least 8 characters"
              size="lg"
              icon="i-lucide-lock"
              required
              class="w-full"
            />
          </UFormField>

          <UFormField label="Confirm Password" name="confirmPassword">
            <UInput
              v-model="form.confirmPassword"
              type="password"
              placeholder="••••••••"
              size="lg"
              icon="i-lucide-lock"
              required
              class="w-full"
            />
          </UFormField>

          <UButton
            type="submit"
            block
            size="lg"
            :loading="isSubmitting"
            class="bg-linear-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 shadow-lg shadow-emerald-500/30"
          >
            <UIcon name="i-lucide-rocket" class="w-5 h-5 mr-2" />
            Create Account
          </UButton>
        </form>

        <div class="mt-6 text-center">
          <p class="text-slate-500 text-sm">
            Already have an account?
            <NuxtLink
              to="/login"
              class="text-emerald-500 hover:text-emerald-400 font-medium ml-1"
            >
              Sign in
            </NuxtLink>
          </p>
        </div>
      </div>

      <!-- Back to home -->
      <div class="mt-6 text-center">
        <NuxtLink
          to="/"
          class="text-slate-500 hover:text-slate-600 text-sm inline-flex items-center gap-1"
        >
          <UIcon name="i-lucide-arrow-left" class="w-4 h-4" />
          Back to home
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
