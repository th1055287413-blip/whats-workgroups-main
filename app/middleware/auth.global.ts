export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuthStore();

  if (to.path === "/login") {
    if (auth.isLoggedIn) {
      return navigateTo("/accounts");
    }
    return;
  }

  if (!auth.isLoggedIn) {
    return navigateTo("/login");
  }

  if (to.path.startsWith("/members") && !auth.isLeader) {
    return navigateTo("/accounts");
  }

  if (to.path.startsWith("/activity-logs") && !auth.isLeader) {
    return navigateTo("/accounts");
  }
});
