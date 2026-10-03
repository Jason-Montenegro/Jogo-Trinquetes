import UserRepository from "../repositories/UserRepository.ts";
import Password from "../models/Password.ts";
import SessionToken, { type SessionUser } from "../models/SessionToken.ts";
import { type User } from "../models/Client.ts";
import LoginData from "../dtos/LoginData.ts";
import UserData from "../dtos/UserData.ts";
import {
  InvalidCredentialsError,
  InvalidUserDataError,
  NotAuthenticatedError,
  UserAlreadyExistsError,
} from "../errors/AuthErrors.ts";

// compared against when the user does not exist, so both cases take the same time
const dummyHash = Password.hash("deadbeef7,,.-");

const toSessionUser = (user: User): SessionUser => ({
  username: user.name,
  email: user.email,
  role: user.role,
});

const AuthService = {
  login: async (
    loginData: LoginData,
  ): Promise<{ token: string; user: SessionUser }> => {
    if (loginData.missingFields.length > 0)
      throw new InvalidUserDataError(loginData.missingFields);

    const user = await UserRepository.findByLogin(loginData.username!);
    const passwordMatches = await Password.verify(
      loginData.password!,
      user?.password ?? (await dummyHash),
    );
    if (!user || !passwordMatches) throw new InvalidCredentialsError();

    return { token: SessionToken.create(user.name), user: toSessionUser(user) };
  },

  // the user is read again on every request, so a change of role takes effect immediately
  getSession: async (token: string | undefined): Promise<SessionUser> => {
    const payload = token ? SessionToken.verify(token) : null;
    if (!payload) throw new NotAuthenticatedError();

    const user = await UserRepository.findByUsername(payload.username);
    if (!user) throw new NotAuthenticatedError();

    return toSessionUser(user);
  },

  logout: (token: string | undefined): void => {
    if (token) SessionToken.revoke(token);
  },

  createAdmin: async (userData: UserData): Promise<void> => {
    if (userData.invalidFields.length > 0)
      throw new InvalidUserDataError(userData.invalidFields);
    if (await UserRepository.exists(userData.username, userData.email))
      throw new UserAlreadyExistsError();

    await UserRepository.createAdmin({
      username: userData.username,
      email: userData.email,
      passwordHash: await Password.hash(userData.password),
    });
  },
};

export default AuthService;
