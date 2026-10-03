export type User = {
  name: string;
  email: string;
  password: string;
  role: "admin" | "client";
};

export type Client = {
  user: User;
  categoryName: "regular" | "frequent";
  legalId: string;
  name: string;
  phoneNumber: string;
};
