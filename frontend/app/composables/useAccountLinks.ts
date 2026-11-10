// Account links for the header and mobile menu, based on who is logged in.
export function useAccountLinks() {
  const { currentUser } = useCurrentUser();

  return computed(() => {
    if (!currentUser.value) return storeAuthLinks;
    return currentUser.value.role === "admin"
      ? storeAdminLinks
      : storeClientLinks;
  });
}
