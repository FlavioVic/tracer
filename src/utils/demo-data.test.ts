import { describe, expect, it } from "vitest";
import { buildDemoLinks } from "./demo-data";

const now = new Date("2027-01-15T12:00:00Z");

describe("buildDemoLinks", () => {
  it("monta links com slugs diferentes e pelo menos um inativo", () => {
    const links = buildDemoLinks(now);
    expect(new Set(links.map((l) => l.slug)).size).toBe(links.length);
    expect(links.some((l) => l.ativo)).toBe(true);
    expect(links.some((l) => !l.ativo)).toBe(true);
  });

  it.each([0, 0.5, 0.999999])("só gera cliques entre a criação do link e agora (random=%s)", (value) => {
    for (const link of buildDemoLinks(now, () => value)) {
      expect(link.clicks.length).toBeGreaterThan(0);
      for (const click of link.clicks) {
        expect(click.timestamp.getTime()).toBeLessThanOrEqual(now.getTime());
        expect(click.timestamp.getTime()).toBeGreaterThan(link.createdAt.getTime());
      }
    }
  });
});
