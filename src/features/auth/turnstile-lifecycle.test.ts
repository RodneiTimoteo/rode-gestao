import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createTurnstileWidgetController,
  type TurnstileApi,
  type TurnstileRenderOptions,
} from "./turnstile-lifecycle.ts";

function createHarness() {
  const events: string[] = [];
  const rendered: Array<{ container: HTMLElement; options: TurnstileRenderOptions }> = [];
  const resets: string[] = [];
  const removals: string[] = [];

  const api: TurnstileApi = {
    render(container, options) {
      rendered.push({ container, options });
      return `widget-${rendered.length}`;
    },
    reset(widgetId) {
      resets.push(widgetId);
    },
    remove(widgetId) {
      removals.push(widgetId);
    },
  };

  const callbacks = {
    onToken(token: string) {
      events.push(token ? "token-received" : "empty-token");
    },
    onExpired() {
      events.push("expired");
    },
    onTimeout() {
      events.push("timeout");
    },
    onError() {
      events.push("error");
    },
  };

  return { api, callbacks, events, rendered, resets, removals };
}

describe("ciclo de vida do Turnstile", () => {
  it("monta quando o script já está disponível e não duplica o widget", () => {
    const harness = createHarness();
    const container = {} as HTMLElement;
    const controller = createTurnstileWidgetController(container, "site-key", harness.callbacks);

    assert.equal(controller.render(harness.api), true);
    assert.equal(controller.render(harness.api), false);
    assert.equal(controller.isMounted(), true);
    assert.equal(harness.rendered.length, 1);
    assert.equal(harness.rendered[0]?.container, container);
  });

  it("aguarda o script e monta quando a API se torna disponível", () => {
    const harness = createHarness();
    const controller = createTurnstileWidgetController({} as HTMLElement, "site-key", harness.callbacks);

    assert.equal(controller.render(), false);
    assert.equal(controller.isMounted(), false);
    assert.equal(controller.render(harness.api), true);
    assert.equal(controller.isMounted(), true);
  });

  it("recebe token mesmo sem desafio visual e configura renovação automática", () => {
    const harness = createHarness();
    const controller = createTurnstileWidgetController({} as HTMLElement, "site-key", harness.callbacks);
    controller.render(harness.api);

    const options = harness.rendered[0]?.options;
    assert.ok(options);
    assert.equal(options.appearance, "interaction-only");
    assert.equal(options.execution, "render");
    assert.equal(options["refresh-expired"], "auto");
    assert.equal(options["refresh-timeout"], "auto");
    assert.equal(options["response-field"], false);

    options.callback("opaque-test-token");
    assert.deepEqual(harness.events, ["token-received"]);
  });

  it("propaga expiração, timeout e falha sem reaproveitar o token", () => {
    const harness = createHarness();
    const controller = createTurnstileWidgetController({} as HTMLElement, "site-key", harness.callbacks);
    controller.render(harness.api);

    const options = harness.rendered[0]?.options;
    assert.ok(options);
    options["expired-callback"]();
    options["timeout-callback"]();
    options["error-callback"]();

    assert.deepEqual(harness.events, ["expired", "timeout", "error"]);
  });

  it("renova após reset e aceita um novo token em tentativa repetida", () => {
    const harness = createHarness();
    const controller = createTurnstileWidgetController({} as HTMLElement, "site-key", harness.callbacks);
    controller.render(harness.api);

    const options = harness.rendered[0]?.options;
    assert.ok(options);
    options.callback("first-opaque-token");
    assert.equal(controller.reset(harness.api), true);
    options.callback("second-opaque-token");

    assert.deepEqual(harness.resets, ["widget-1"]);
    assert.deepEqual(harness.events, ["token-received", "token-received"]);
  });

  it("remove na desmontagem e permite remontar uma nova instância", () => {
    const harness = createHarness();
    const container = {} as HTMLElement;
    const first = createTurnstileWidgetController(container, "site-key", harness.callbacks);
    first.render(harness.api);
    first.remove(harness.api);

    const second = createTurnstileWidgetController(container, "site-key", harness.callbacks);
    second.render(harness.api);

    assert.equal(first.isMounted(), false);
    assert.equal(second.isMounted(), true);
    assert.deepEqual(harness.removals, ["widget-1"]);
    assert.equal(harness.rendered.length, 2);
  });

  it("mantém duas instâncias independentes com um único script compartilhado", () => {
    const harness = createHarness();
    const first = createTurnstileWidgetController({} as HTMLElement, "site-key", harness.callbacks);
    const second = createTurnstileWidgetController({} as HTMLElement, "site-key", harness.callbacks);
    first.render(harness.api);
    second.render(harness.api);

    assert.equal(harness.rendered.length, 2);
    first.reset(harness.api);
    second.reset(harness.api);
    assert.deepEqual(harness.resets, ["widget-1", "widget-2"]);
  });

  it("transforma falha de renderização em estado seguro", () => {
    const harness = createHarness();
    const failingApi: TurnstileApi = {
      ...harness.api,
      render() {
        throw new Error("render failed");
      },
    };
    const controller = createTurnstileWidgetController({} as HTMLElement, "site-key", harness.callbacks);

    assert.equal(controller.render(failingApi), false);
    assert.equal(controller.isMounted(), false);
    assert.deepEqual(harness.events, ["error"]);
  });
});
