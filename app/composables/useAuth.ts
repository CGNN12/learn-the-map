interface User {
  id: number;
  email: string;
}

interface AuthState {
  user: User | null;
  authenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
}

export function useAuth() {
  const state = useState<AuthState>("auth", () => ({
    user: null,
    authenticated: false,
    isAdmin: false,
    loading: true,
  }));

  const toast = useToast();

  async function fetchUser() {
    state.value.loading = true;
    try {
      const { data } = await useFetch<{
        authenticated: boolean;
        user: User | null;
        isAdmin: boolean;
      }>("/api/auth/me");
      if (data.value) {
        state.value.authenticated = data.value.authenticated;
        state.value.user = data.value.user;
        state.value.isAdmin = data.value.isAdmin ?? false;
      }
    } catch {
      state.value.authenticated = false;
      state.value.user = null;
      state.value.isAdmin = false;
    } finally {
      state.value.loading = false;
    }
  }

  async function login(email: string, password: string) {
    try {
      const response = await $fetch<{ success: boolean; user: User }>(
        "/api/auth/login",
        {
          method: "POST",
          body: { email, password },
        },
      );

      state.value.authenticated = true;
      state.value.user = response.user;

      // Fetch full user data including admin status
      await fetchUser();

      toast.add({
        title: "Welcome back!",
        description: "You have successfully logged in.",
        color: "success",
      });

      return { success: true };
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.add({
        title: "Login Failed",
        description: err.data?.message || "Invalid credentials",
        color: "error",
      });
      return { success: false, error: err.data?.message };
    }
  }

  async function register(email: string, password: string) {
    try {
      const response = await $fetch<{ success: boolean; user: User }>(
        "/api/auth/register",
        {
          method: "POST",
          body: { email, password },
        },
      );

      state.value.authenticated = true;
      state.value.user = response.user;

      toast.add({
        title: "Account Created!",
        description: "Welcome to Learn The Map!",
        color: "success",
      });

      return { success: true };
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.add({
        title: "Registration Failed",
        description: err.data?.message || "Could not create account",
        color: "error",
      });
      return { success: false, error: err.data?.message };
    }
  }

  async function logout() {
    try {
      await $fetch("/api/auth/logout", { method: "POST" });
      state.value.authenticated = false;
      state.value.user = null;
      state.value.isAdmin = false;

      toast.add({
        title: "Logged Out",
        description: "See you next time!",
        color: "neutral",
      });

      await navigateTo("/login");
    } catch {
      // Still clear local state on error
      state.value.authenticated = false;
      state.value.user = null;
      state.value.isAdmin = false;
    }
  }

  return {
    user: computed(() => state.value.user),
    authenticated: computed(() => state.value.authenticated),
    isAdmin: computed(() => state.value.isAdmin),
    loading: computed(() => state.value.loading),
    fetchUser,
    login,
    register,
    logout,
  };
}
