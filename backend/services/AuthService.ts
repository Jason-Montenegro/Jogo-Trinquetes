import UserRepository from "../repositories/UserRepository.ts";
import Password from "../models/Password.ts";
import SessionToken, { type SessionUser } from "../models/SessionToken.ts";
import { type Client } from "../models/Client.ts";
import { type User } from "../models/User.ts";
import UserData from "../dtos/UserData.ts";
import LoginData from "../dtos/LoginData.ts";
import ClientData from "../dtos/ClientData.ts";
import {
  InvalidCredentialsError,
  NotAuthenticatedError,
  NotClientError,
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
    loginData.assertValid();
    const user = await UserRepository.findByLogin(loginData.login);
    if (!user) throw new InvalidCredentialsError();
    const passwordMatches = await Password.verify(
      loginData.password,
      user?.password ?? (await dummyHash),
    );
    if (!passwordMatches) throw new InvalidCredentialsError();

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

  getAccount: async (token: string | undefined): Promise<Client> => {
    const user = await AuthService.getSession(token);
    const client = await UserRepository.findClientByUsername(user.username);
    if (!client) throw new NotClientError();

    return client;
  },

  logout: (token: string | undefined): void => {
    if (token) SessionToken.revoke(token);
  },

  createAdmin: async (userData: UserData): Promise<void> => {
    userData.assertValid();
    if (await UserRepository.exists(userData.username, userData.email))
      throw new UserAlreadyExistsError(userData.username);

    await UserRepository.createAdmin({
      username: userData.username,
      email: userData.email,
      passwordHash: await Password.hash(userData.password),
    });
  },

  signupClient: async (clientData: ClientData): Promise<Client> => {
    clientData.assertValid();

    if (
      await UserRepository.exists(
        clientData.userData.username,
        clientData.userData.email,
      )
    )
      throw new UserAlreadyExistsError(clientData.userData.username);

    await UserRepository.createClient({
      username: clientData.userData.username,
      email: clientData.userData.email,
      passwordHash: await Password.hash(clientData.userData.password),
      fullName: clientData.fullName,
      phoneNumber: clientData.phoneNumber,
      legalId: clientData.legalId,
    });

    return {
      username: clientData.userData.username,
      email: clientData.userData.email,
      legalId: clientData.legalId,
      fullName: clientData.fullName,
      phoneNumber: clientData.phoneNumber,
      categoryName: "regular",
    };
  },
};

export default AuthService;
