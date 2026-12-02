import UserRepository from "../repositories/UserRepository.ts";
import Password from "../models/Password.ts";
import SessionToken, { type SessionUser } from "../models/SessionToken.ts";
import { type Client } from "../models/Client.ts";
import { type User } from "../models/User.ts";
import UserData from "../dtos/UserData.ts";
import LoginData from "../dtos/LoginData.ts";
import ClientData from "../dtos/ClientData.ts";
import AccountUpdateData from "../dtos/AccountUpdateData.ts";
import {
  EmailAlreadyInUseError,
  InvalidCurrentPasswordError,
  WrongCurrentPasswordError,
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

  // the client changes its own email and phone; a new email needs the current
  // password because it is also a login. Returns the changed fields.
  updateAccount: async (
    token: string | undefined,
    data: AccountUpdateData,
  ): Promise<{ account: Client; changed: string[] }> => {
    const account = await AuthService.getAccount(token);
    // an invalid email is empty here and already reported, so it asks for no password
    const emailChanged =
      data.email !== "" && data.email !== account.email.toLowerCase();
    if (emailChanged && data.currentPassword === "")
      data.validationErrors.push(
        new InvalidCurrentPasswordError("Required to change the email"),
      );
    data.assertValid();

    if (emailChanged) {
      const user = await UserRepository.findByUsername(account.username);
      if (!user) throw new NotAuthenticatedError();
      if (!(await Password.verify(data.currentPassword, user.password)))
        throw new WrongCurrentPasswordError();
      if (await UserRepository.emailTakenByOther(data.email, account.username))
        throw new EmailAlreadyInUseError();
    }

    const changed = [
      ...(emailChanged ? ["email"] : []),
      ...(data.phoneNumber !== account.phoneNumber ? ["phoneNumber"] : []),
    ];
    if (changed.length)
      await UserRepository.updateContact(account.username, {
        email: data.email,
        phoneNumber: data.phoneNumber,
      });
    return {
      account: { ...account, email: data.email, phoneNumber: data.phoneNumber },
      changed,
    };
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
