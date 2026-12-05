import { describe, it, expect } from "vitest";
import { normalizeCref } from "../../lib/cref";

describe("normalizeCref", () => {
  it("completa o número e a UF no formato do CONFEF", () => {
    expect(normalizeCref("12345-G", "SP")).toEqual({ ok: true, cref: "012345-G/SP" });
    expect(normalizeCref("012345g/sp", "SP")).toEqual({ ok: true, cref: "012345-G/SP" });
    expect(normalizeCref(" CREF 4321 p rj ", "RJ")).toEqual({ ok: true, cref: "004321-P/RJ" });
  });

  it("recusa UF diferente da escolhida", () => {
    const result = normalizeCref("012345-G/MG", "SP");
    expect(result.ok).toBe(false);
  });

  it("recusa formato sem categoria, letras soltas ou número zerado", () => {
    expect(normalizeCref("123456", "SP").ok).toBe(false);
    expect(normalizeCref("abc", "SP").ok).toBe(false);
    expect(normalizeCref("1234567-G", "SP").ok).toBe(false);
    expect(normalizeCref("000000-G", "SP").ok).toBe(false);
  });
});
