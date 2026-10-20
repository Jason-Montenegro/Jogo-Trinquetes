export interface ApiAuthLoginResponse {
  user: {
    username: string;
    email: string;
    role: string;
  };
}

export interface ApiAuthError {
  error: {
    type: string;
    message: string;
    fields?: string[];
  };
}
