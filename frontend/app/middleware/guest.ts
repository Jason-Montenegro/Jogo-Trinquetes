export default defineNuxtRouteMiddleware(async () => {
  const { fetchCurrentUser } = useCurrentUser();
  const user = await fetchCurrentUser();

  if (user) return navigateTo("/");
});
