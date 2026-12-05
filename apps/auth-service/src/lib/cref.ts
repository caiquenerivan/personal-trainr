// Registro CREF no formato do CONFEF: número, categoria e UF do conselho
// regional, ex.: 012345-G/SP (G = graduado, P = provisionado).
// Aceita o que a pessoa costuma digitar ("12345-G", "012345G/SP",
// "12345 g sp") e devolve sempre o formato completo, com a UF escolhida.

const CREF_PATTERN = /^(\d{1,6})-?([GP])(?:\/?([A-Z]{2}))?$/;

export type CrefCheck = { ok: true; cref: string } | { ok: false; message: string };

export function normalizeCref(input: string, state: string): CrefCheck {
  const compact = input.toUpperCase().replace(/\s+/g, "").replace(/^CREF/, "");
  const match = compact.match(CREF_PATTERN);
  if (!match) {
    return {
      ok: false,
      message: "CREF inválido. Use o formato da sua carteira, ex.: 012345-G/SP",
    };
  }
  const [, number, category, typedState] = match;
  if (Number(number) === 0) {
    return { ok: false, message: "CREF inválido: número zerado" };
  }
  if (typedState && typedState !== state) {
    return {
      ok: false,
      message: `O CREF informado é de ${typedState}, mas a UF escolhida é ${state}. O registro vale no estado do conselho que o emitiu.`,
    };
  }
  return { ok: true, cref: `${number.padStart(6, "0")}-${category}/${state}` };
}
