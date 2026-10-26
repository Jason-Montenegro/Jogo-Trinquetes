export interface ApiAuthLoginResponse {
  user: {
    username: string;
    email: string;
    role: string;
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
