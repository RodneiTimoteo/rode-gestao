import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { percentage, projectStatusGradient, proposalSegments } from "@/features/dashboard/presentation";

describe("dashboard presentation", () => {
  it("normaliza percentuais sem ultrapassar os limites", () => {
    assert.equal(percentage(2, 5), 40);
    assert.equal(percentage(0, 5), 0);
    assert.equal(percentage(10, 0), 0);
    assert.equal(percentage(9, 3), 100);
  });

  it("gera um gradiente neutro quando não há projetos", () => {
    assert.equal(projectStatusGradient([]), "conic-gradient(var(--soft) 0 100%)");
  });

  it("mantém todos os grupos comerciais no resumo", () => {
    assert.deepEqual(
      proposalSegments({ total: 10, draft: 2, active: 3, approved: 4, closed: 1, approvedValue: 1000 }).map((item) => item.value),
      [2, 3, 4, 1],
    );
  });
});
