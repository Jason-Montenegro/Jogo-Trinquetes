export default defineNuxtRouteMiddleware(async () => {
  const { fetchCurrentUser } = useCurrentUser();
  const user = await fetchCurrentUser();

  if (!user) return navigateTo("/login");
  if (user.role !== "admin") return navigateTo("/");
});
