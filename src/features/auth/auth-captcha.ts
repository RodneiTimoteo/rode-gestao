export type CaptchaTokenStore = {
  current: string;
};

export type PreparedAuthCaptcha =
  | { ok: true; options?: { captchaToken: string } }
  | { ok: false };

type AuthOperationResult = PromiseLike<{ error: unknown | null }>;

export type PasswordAuthClient = {
  auth: {
    signInWithPassword(credentials: {
      email: string;
      password: string;
      options?: { captchaToken: string };
    }): AuthOperationResult;
    resetPasswordForEmail(email: string, options: {
      redirectTo: string;
      captchaToken?: string;
    }): AuthOperationResult;
  };
};

export function consumeAuthCaptchaToken(
  required: boolean,
  tokenStore: CaptchaTokenStore,
): PreparedAuthCaptcha {
  if (!required) return { ok: true };

  const captchaToken = tokenStore.current.trim();
  tokenStore.current = "";

  if (!captchaToken) return { ok: false };
  return { ok: true, options: { captchaToken } };
}

export async function signInWithPasswordCaptcha(
  client: PasswordAuthClient,
  email: string,
  password: string,
  captchaOptions?: { captchaToken: string },
) {
  return client.auth.signInWithPassword({
    email,
    password,
    ...(captchaOptions ? { options: captchaOptions } : {}),
  });
}

export async function requestPasswordResetCaptcha(
  client: PasswordAuthClient,
  email: string,
  redirectTo: string,
  captchaOptions?: { captchaToken: string },
) {
  return client.auth.resetPasswordForEmail(email, {
    redirectTo,
    ...captchaOptions,
  });
}
