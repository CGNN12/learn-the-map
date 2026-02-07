export default defineNuxtRouteMiddleware(async () => {
  // Only run on client side
  if (import.meta.server) return;

  const { authenticated, loading, fetchUser } = useAuth();

  // Wait for auth state to be determined
  if (loading.value) {
    await fetchUser();
  }

  // If not authenticated, redirect to login
  if (!authenticated.value) {
    return navigateTo("/login");
  }
});
