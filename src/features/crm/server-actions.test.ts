import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { after, before, describe, it, mock } from "node:test";

const contextModule = pathToFileURL(resolve("src/features/crm/server/context.ts")).href;
const mockModule = mock.module.bind(mock) as unknown as (specifier: string, options: { exports: Record<string, unknown> }) => void;
let currentContext: unknown;

before(() => {
  mockModule(contextModule, { exports: { getCrmContext: async () => currentContext } });
  mockModule("next/cache", { exports: { revalidatePath: () => undefined } });
  mockModule("next/navigation", { exports: { redirect: () => { throw new Error("redirect"); } } });
});

after(() => mock.restoreAll());

describe("Server Actions do CRM em modo viewer", () => {
  it("rejeita chamada direta antes de consultar ou gravar no Supabase", async () => {
    let databaseCalls = 0;
    currentContext = {
      status: "ready",
      user: { id: "10000000-0000-4000-8000-000000000001" },
      organization: { id: "20000000-0000-4000-8000-000000000001", role: "viewer" },
      supabase: { from: () => { databaseCalls++; return {}; } },
    };
    const formData = new FormData();
    formData.set("kind", "company");
    formData.set("name", "Cliente bloqueado");
    formData.set("status", "lead");

    const { createClientAction } = await import("./actions.ts");
    const result = await createClientAction({ status: "idle", message: "" }, formData);
    assert.equal(result.status, "error");
    assert.match(result.message, /somente para leitura/);
    assert.equal(databaseCalls, 0);
  });
});
