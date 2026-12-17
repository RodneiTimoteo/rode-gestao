export const DEMO_SUPABASE_URL = "https://grsfwsovrjcyxhjpgzcl.supabase.co";

export type DemoAuthenticationEnvironment = {
  accessEnabled?: string;
  captchaEnabled?: string;
  supabaseUrl?: string;
  turnstileSiteKey?: string;
};

export type DemoCaptchaConfiguration =
  | { enabled: true; turnstileSiteKey: string }
  | {
      enabled: false;
      reason: "flag_disabled" | "supabase_url_mismatch" | "turnstile_site_key_missing";
    };

export type DemoAccessConfiguration =
  | { enabled: true; turnstileSiteKey: string }
  | {
      enabled: false;
      reason:
        | "flag_disabled"
        | "captcha_disabled"
        | "supabase_url_mismatch"
        | "turnstile_site_key_missing";
    };

export type DemoAuthenticationConfiguration = {
  captcha: DemoCaptchaConfiguration;
  access: DemoAccessConfiguration;
};

export function resolveDemoCaptchaConfiguration(
  environment: DemoAuthenticationEnvironment,
): DemoCaptchaConfiguration {
  if (environment.captchaEnabled !== "true") {
    return { enabled: false, reason: "flag_disabled" };
  }

  if (environment.supabaseUrl !== DEMO_SUPABASE_URL) {
    return { enabled: false, reason: "supabase_url_mismatch" };
  }

  const turnstileSiteKey = environment.turnstileSiteKey?.trim();
  if (!turnstileSiteKey) {
    return { enabled: false, reason: "turnstile_site_key_missing" };
  }

  return { enabled: true, turnstileSiteKey };
}

export function resolveDemoAccessConfiguration(
  environment: DemoAuthenticationEnvironment,
): DemoAccessConfiguration {
  if (environment.accessEnabled !== "true") {
    return { enabled: false, reason: "flag_disabled" };
  }

  if (environment.supabaseUrl !== DEMO_SUPABASE_URL) {
    return { enabled: false, reason: "supabase_url_mismatch" };
  }

  if (environment.captchaEnabled !== "true") {
    return { enabled: false, reason: "captcha_disabled" };
  }

  const turnstileSiteKey = environment.turnstileSiteKey?.trim();
  if (!turnstileSiteKey) {
    return { enabled: false, reason: "turnstile_site_key_missing" };
  }

  return { enabled: true, turnstileSiteKey };
}

export function resolveDemoAuthenticationConfiguration(
  environment: DemoAuthenticationEnvironment,
): DemoAuthenticationConfiguration {
  return {
    captcha: resolveDemoCaptchaConfiguration(environment),
    access: resolveDemoAccessConfiguration(environment),
  };
}

export function getDemoAuthenticationConfiguration(): DemoAuthenticationConfiguration {
  return resolveDemoAuthenticationConfiguration({
    accessEnabled: process.env.NEXT_PUBLIC_DEMO_ACCESS_ENABLED,
    captchaEnabled: process.env.NEXT_PUBLIC_DEMO_CAPTCHA_ENABLED,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  });
}

type DemoUser = {
  is_anonymous?: boolean;
};

type DemoSession = {
  user: DemoUser;
};

type AsyncResult<T> = PromiseLike<{
  data: T;
  error: unknown | null;
}>;

export type DemoAccessClient = {
  auth: {
    getSession(): AsyncResult<{ session: DemoSession | null }>;
    getUser(): AsyncResult<{ user: DemoUser | null }>;
    signInAnonymously(credentials: {
      options: { captchaToken: string };
    }): AsyncResult<{ user: DemoUser | null }>;
    signOut(options: { scope: "local" }): PromiseLike<{ error: unknown | null }>;
  };
  rpc(functionName: "claim_demo_viewer_access"): AsyncResult<unknown>;
};

export type DemoAccessResult =
  | "granted"
  | "existing_permanent_session"
  | "captcha_missing"
  | "authentication_failed"
  | "grant_failed";

function hasValidGrant(data: unknown) {
  if (!Array.isArray(data) || data.length !== 1) return false;
  const grant = data[0];
  return Boolean(
    grant
      && typeof grant === "object"
      && "granted_role" in grant
      && grant.granted_role === "viewer"
      && "granted_organization_id" in grant
      && typeof grant.granted_organization_id === "string"
      && "expires_at" in grant
      && typeof grant.expires_at === "string",
  );
}

async function signOutLocally(client: DemoAccessClient) {
  try {
    await client.auth.signOut({ scope: "local" });
  } catch {
    // A falha original continua sendo apresentada sem expor detalhes internos.
  }
}

async function claimViewerAccess(client: DemoAccessClient): Promise<DemoAccessResult> {
  try {
    const { data, error } = await client.rpc("claim_demo_viewer_access");
    if (error || !hasValidGrant(data)) {
      await signOutLocally(client);
      return "grant_failed";
    }
    return "granted";
  } catch {
    await signOutLocally(client);
    return "grant_failed";
  }
}

export async function startDemoAccess(
  client: DemoAccessClient,
  captchaToken: string,
): Promise<DemoAccessResult> {
  try {
    const sessionResult = await client.auth.getSession();
    if (sessionResult.data.session) {
      const userResult = await client.auth.getUser();
      if (!userResult.error && userResult.data.user) {
        if (!userResult.data.user.is_anonymous) {
          return "existing_permanent_session";
        }
        return claimViewerAccess(client);
      }

      await signOutLocally(client);
    }

    const normalizedCaptchaToken = captchaToken.trim();
    if (!normalizedCaptchaToken) return "captcha_missing";

    const signInResult = await client.auth.signInAnonymously({
      options: { captchaToken: normalizedCaptchaToken },
    });
    if (signInResult.error || !signInResult.data.user) {
      return "authentication_failed";
    }

    return claimViewerAccess(client);
  } catch {
    return "authentication_failed";
  }
}
