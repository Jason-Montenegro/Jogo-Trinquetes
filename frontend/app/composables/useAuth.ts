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

  // currentPassword is only needed when the email changes
  const updateAccount = async (body: {
    email: string;
    phoneNumber: string;
    currentPassword?: string;
  }) => api<ApiAccountResponse>("/auth/account", { method: "PATCH", body });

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
    updateAccount,
    signup,
  };
}
