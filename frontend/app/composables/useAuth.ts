export function useAuthActions() {
  const api = useApi();

  const login = async (username: string, password: string) =>
    api<ApiAuthLoginResponse>("/auth/login", {
      method: "POST",
      body: { username, password },
    });

  const logout = async () => api("/auth/logout", { method: "POST" });

  const getSession = () => api<ApiAuthLoginResponse>("/auth/session");

  const getAccount = () => api<ApiAccountResponse>("/auth/account");

  const signup = async (
    username: string,
    password: string,
    email: string,
    legalId: string,
    phoneNumber: string,
    fullName: string,
  ) =>
    api<ApiAuthLoginResponse>("/auth/signup", {
      method: "POST",
      body: {
        username,
        password,
        email,
        fullName,
        legalId,
        phoneNumber,
      },
    });

  return {
    login,
    logout,
    getSession,
    getAccount,
    signup,
  };
}
