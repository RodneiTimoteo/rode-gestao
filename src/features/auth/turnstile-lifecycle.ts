export type TurnstileRenderOptions = {
  sitekey: string;
  callback(token: string): void;
  "expired-callback"(): void;
  "timeout-callback"(): void;
  "error-callback"(): void;
  appearance: "interaction-only";
  execution: "render";
  retry: "auto";
  "refresh-expired": "auto";
  "refresh-timeout": "auto";
  "response-field": false;
  size: "flexible";
  theme: "auto";
};

export type TurnstileApi = {
  render(container: HTMLElement, options: TurnstileRenderOptions): string;
  remove(widgetId: string): void;
  reset(widgetId: string): void;
};

export type TurnstileLifecycleCallbacks = {
  onToken(token: string): void;
  onExpired(): void;
  onTimeout(): void;
  onError(): void;
};

export type TurnstileWidgetController = {
  render(api?: TurnstileApi): boolean;
  reset(api?: TurnstileApi): boolean;
  remove(api?: TurnstileApi): void;
  isMounted(): boolean;
};

export function createTurnstileWidgetController(
  container: HTMLElement,
  siteKey: string,
  callbacks: TurnstileLifecycleCallbacks,
): TurnstileWidgetController {
  let widgetId: string | null = null;

  return {
    render(api) {
      if (!api || widgetId) return false;

      try {
        widgetId = api.render(container, {
          sitekey: siteKey,
          callback: callbacks.onToken,
          "expired-callback": callbacks.onExpired,
          "timeout-callback": callbacks.onTimeout,
          "error-callback": callbacks.onError,
          appearance: "interaction-only",
          execution: "render",
          retry: "auto",
          "refresh-expired": "auto",
          "refresh-timeout": "auto",
          "response-field": false,
          size: "flexible",
          theme: "auto",
        });
        return true;
      } catch {
        callbacks.onError();
        return false;
      }
    },

    reset(api) {
      if (!api || !widgetId) return false;

      try {
        api.reset(widgetId);
        return true;
      } catch {
        callbacks.onError();
        return false;
      }
    },

    remove(api) {
      if (api && widgetId) {
        try {
          api.remove(widgetId);
        } catch {
          // A desmontagem não deve interromper uma navegação em andamento.
        }
      }
      widgetId = null;
    },

    isMounted() {
      return widgetId !== null;
    },
  };
}
