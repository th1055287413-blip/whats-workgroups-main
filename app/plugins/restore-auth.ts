export default defineNuxtPlugin(async () => {
  if (import.meta.server) return;
  const auth = useAuthStore();
  if (auth.isLoggedIn && !auth.agent) {
    try {
      await auth.fetchProfile();
    } catch {
      auth.token = null;
    }
  }
});
