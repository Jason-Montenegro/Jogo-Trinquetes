import type { InjectionKey, Ref } from "vue";

export type CurrentUser = ApiAuthLoginResponse["user"];

export interface CurrentUserContext {
  currentUser: Ref<CurrentUser | null>;
  setCurrentUser: (user: CurrentUser | null) => void;
}

export const PROVIDE_CURRENT_USER_KEY: InjectionKey<CurrentUserContext> =
  Symbol("CURRENT_USER");
