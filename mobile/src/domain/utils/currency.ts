export const MAX_PRICE_CENTS = 99_999_999;

function assertIntegerCents(cents: number): void {
  if (!Number.isInteger(cents) || !Number.isSafeInteger(cents)) {
    throw new RangeError(`Valor em centavos deve ser inteiro seguro (recebido: ${cents}).`);
  }
}

function addThousandSeparators(integerDigits: string): string {
  const normalized = integerDigits.replace(/^0+(?=\d)/, '') || '0';
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Formats an integer amount in cents to pt-BR decimal representation without the `R$` prefix
 * (e.g. `0 -> "0,00"`, `14550 -> "145,50"`, `123456 -> "1.234,56"`).
 */
export function formatCentsToInput(cents: number): string {
  assertIntegerCents(cents);

  const isNegative = cents < 0;
  const absCents = Math.abs(cents);
  const integerPart = Math.floor(absCents / 100);
  const decimalPart = String(absCents % 100).padStart(2, '0');
  const formatted = `${addThousandSeparators(String(integerPart))},${decimalPart}`;

  return isNegative ? `-${formatted}` : formatted;
}

/**
 * Formats an integer amount in cents to deterministic Brazilian Real currency string
 * using standard ASCII spacing (`"R$ 65,00"`, `"-R$ 10,00"`).
 */
export function formatCentsToBrl(cents: number): string {
  assertIntegerCents(cents);

  if (cents < 0) {
    return `-R$ ${formatCentsToInput(Math.abs(cents))}`;
  }

  return `R$ ${formatCentsToInput(cents)}`;
}

function isValidGroupedThousands(integerRaw: string): boolean {
  if (!integerRaw.includes('.')) {
    return /^\d+$/.test(integerRaw);
  }
  return /^\d{1,3}(\.\d{3})+$/.test(integerRaw);
}

/**
 * Parses a BRL currency input string (optionally signed) into integer cents without
 * floating-point arithmetic. Returns `null` when the string is empty or malformed.
 */
export function parseSignedBrlToCents(raw: string): number | null {
  let cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) {
    return null;
  }

  let isNegative = false;
  if (cleaned.startsWith('-') || cleaned.startsWith('+')) {
    isNegative = cleaned.startsWith('-');
    cleaned = cleaned.slice(1);
  }

  if (/^r\$/i.test(cleaned)) {
    cleaned = cleaned.slice(2);
    if (cleaned.startsWith('-') || cleaned.startsWith('+')) {
      if (isNegative) {
        return null;
      }
      isNegative = cleaned.startsWith('-');
      cleaned = cleaned.slice(1);
    }
  }

  if (!cleaned || !/^[\d.,]+$/.test(cleaned)) {
    return null;
  }

  let integerDigits = '';
  let decimalDigits = '00';

  if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    if (parts.length !== 2) {
      return null;
    }

    const [rawInt, rawDec] = parts;
    if (!rawInt && !rawDec) {
      return null;
    }

    if (rawInt.length > 0 && !isValidGroupedThousands(rawInt)) {
      return null;
    }

    if (!/^\d{1,2}$/.test(rawDec)) {
      return null;
    }

    integerDigits = rawInt.length > 0 ? rawInt.replace(/\./g, '') : '0';
    decimalDigits = rawDec.length === 1 ? `${rawDec}0` : rawDec;
  } else if (cleaned.includes('.')) {
    const singleDecimalMatch = /^(\d+)\.(\d{1,2})$/.exec(cleaned);
    if (singleDecimalMatch) {
      integerDigits = singleDecimalMatch[1];
      const rawDec = singleDecimalMatch[2];
      decimalDigits = rawDec.length === 1 ? `${rawDec}0` : rawDec;
    } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
      integerDigits = cleaned.replace(/\./g, '');
    } else {
      return null;
    }
  } else {
    if (!/^\d+$/.test(cleaned)) {
      return null;
    }
    integerDigits = cleaned;
  }

  const parsedInt = Number(integerDigits);
  const parsedDec = Number(decimalDigits);
  const totalAbs = parsedInt * 100 + parsedDec;

  if (!Number.isSafeInteger(totalAbs)) {
    return null;
  }

  if (totalAbs === 0) {
    return 0;
  }

  return isNegative ? -totalAbs : totalAbs;
}

/**
 * Parses a non-negative BRL currency string into integer cents.
 * Returns `null` when empty, malformed, or negative.
 */
export function parseBrlToCents(raw: string): number | null {
  const parsed = parseSignedBrlToCents(raw);
  if (parsed === null || parsed < 0) {
    return null;
  }
  return parsed;
}

/**
 * Applies an ATM/POS-style centavos digit mask (`"6500" -> { formatted: "65,00", cents: 6500 }`),
 * capped at `MAX_PRICE_CENTS`.
 */
export function maskBrlDigitsToInput(raw: string): {
  formatted: string;
  cents: number;
} {
  const digitsOnly = raw.replace(/\D/g, '');
  if (!digitsOnly) {
    return { formatted: '0,00', cents: 0 };
  }

  const rawValue = Number(digitsOnly);
  const cents =
    !Number.isSafeInteger(rawValue) || rawValue > MAX_PRICE_CENTS
      ? MAX_PRICE_CENTS
      : rawValue;

  return {
    formatted: formatCentsToInput(cents),
    cents,
  };
}

/**
 * Keeps only digits, decimal/thousand separators and an optional leading minus sign
 * so users can type naturally while negative inputs remain detectable for inline errors.
 */
export function sanitizePriceInput(raw: string): string {
  const withoutPrefix = raw.trim().replace(/^r\$\s*/i, '');
  const hasLeadingMinus = withoutPrefix.startsWith('-');
  const body = withoutPrefix.replace(/[^\d.,]/g, '');
  return hasLeadingMinus ? `-${body}` : body;
}

/**
 * Formats procedure duration in minutes according to Spec 06 (`"45 min"`).
 */
export function formatDurationMinutes(minutes: number): string {
  return `${minutes} min`;
}
