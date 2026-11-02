export type Redacted = { sourceEmailId: string; text: string; tokens: ReadonlyMap<string, string> };
const issued = new WeakSet<object>();
const sourceMaps = new WeakMap<object, Map<string, string>>();
const token = /\[(?:AMOUNT|PHONE|URL|EMAIL)_\d+\]/g;
const number = String.raw`\d+(?:[,.]\d+)*(?:\s?[kKmM])?`;
const currency = String.raw`(?:[$\u20ac\u00a3]\s?${number}|(?:USD|EUR|GBP)\s?${number}|${number}\s?(?:USD|EUR|GBP)|\b\d+(?:\.\d+)?[kK]\b)`;
const amount = String.raw`${currency}(?:\s?(?:-|\u2013|\u2014|to)\s?(?:${currency}|${number}))?(?:\s?(?:USD|EUR|GBP))?(?:\s?(?:(?:per|a)\s+(?:hour|year|annum)|/\s?(?:hr|hour|yr|year)))?`;
const patterns = [
  ['URL', /https?:\/\/[^\s<>"\[\]]+|www\.[^\s<>"\[\]]+/gi],
  ['EMAIL', /[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9.-]*[A-Z0-9])?\.[A-Z]{2,}/gi],
  ['AMOUNT', new RegExp(amount, 'gi')],
  ['PHONE', /(?<![\w])(?:\+\d{1,3}[ .-]?)?(?:\(\d{3}\)[ .-]?|\d{3}[ .-])?\d{3}[ .-]\d{4}(?:\s?(?:ext\.?|x)\s?\d+)?(?!\d)/gi],
] as const;

export function redact(sourceEmailId: string, text: string): Redacted {
  if (!/^[a-f0-9]{16}$/.test(sourceEmailId)) throw new Error('Invalid redaction source');
  const candidates: { kind: string; start: number; end: number; value: string; rank: number }[] = [];
  patterns.forEach(([kind, regex], rank) => {
    for (const match of text.matchAll(regex)) {
      let value = match[0];
      if (kind === 'URL') value = value.replace(/[.,;!?)]+$/, '');
      candidates.push({ kind, start: match.index!, end: match.index! + value.length, value, rank });
    }
  });
  const selected: typeof candidates = [];
  for (const candidate of candidates.sort((a, b) => a.rank - b.rank || a.start - b.start)) {
    if (!selected.some(other => candidate.start < other.end && candidate.end > other.start)) selected.push(candidate);
  }
  selected.sort((a, b) => a.start - b.start);
  const counts: Record<string, number> = {}, tokens = new Map<string, string>();
  let result = '', offset = 0;
  for (const match of selected) {
    const key = `[${match.kind}_${counts[match.kind] = (counts[match.kind] ?? 0) + 1}]`;
    result += text.slice(offset, match.start) + key; offset = match.end; tokens.set(key, match.value);
  }
  const output = Object.freeze({ sourceEmailId, text: result + text.slice(offset), tokens });
  issued.add(output); sourceMaps.set(output, new Map(tokens));
  return output;
}

export function isRedacted(value: unknown): value is Redacted {
  return !!value && typeof value === 'object' && issued.has(value);
}

export function restore(text: string, sourceEmailId: string, source: Redacted): string {
  if (!isRedacted(source) || source.sourceEmailId !== sourceEmailId) throw new Error('Restoration source mismatch');
  return text.replace(token, key => {
    const value = sourceMaps.get(source)!.get(key);
    if (value === undefined) throw new Error('Unresolved redaction token');
    return value;
  });
}

export function assertNoTokens(text: string): void {
  if (/\[(?:AMOUNT|PHONE|URL|EMAIL)_[^\]]*\]/.test(text)) throw new Error('Unresolved redaction token');
}
