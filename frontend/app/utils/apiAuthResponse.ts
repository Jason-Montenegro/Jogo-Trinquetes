export interface ApiAuthLoginResponse {
  user: {
    username: string;
    email: string;
    role: string;
  };
}

// GET /auth/account, only for clients
export interface ApiAccountResponse {
  account: {
    username: string;
    email: string;
    legalId: string;
    fullName: string;
    phoneNumber: string; // "" when the client has none
    categoryName: string; // "regular" | "frecuente"
  };
}

// every backend error has this shape, "errors" only comes with VALIDATION_FAILED
export interface ApiAuthError {
  error: {
    code: string;
    message: string;
    errors?: { code: string; message: string }[];
  };
}
