type CurrentUser = ApiAuthLoginResponse["user"];

export function useCurrentUser() {
  const currentUser = useState<CurrentUser | null>("current-user", () => null);
  const loaded = useState("current-user-loaded", () => false);
  const auth = useAuthActions();

  const fetchCurrentUser = async () => {
    if (loaded.value) return currentUser.value;
    try {
      currentUser.value = (await auth.getSession()).user;
    } catch {
      currentUser.value = null; // no current session
    }
    loaded.value = true;
    return currentUser.value;
  };

  const setCurrentUser = (user: CurrentUser | null) => {
    currentUser.value = user ? { ...user } : null;
    loaded.value = true;
  };

  return { currentUser, fetchCurrentUser, setCurrentUser };
}
