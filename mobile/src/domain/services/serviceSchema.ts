import {
  SERVICE_CATEGORIES,
  type ServiceCategory,
} from '@/infrastructure/database/types';
import {
  MAX_PRICE_CENTS,
  parseSignedBrlToCents,
} from '@/domain/utils/currency';

export const SERVICE_FILTER_ALL = 'Todas' as const;

export type ServiceCategoryFilter = typeof SERVICE_FILTER_ALL | ServiceCategory;

export const SERVICE_CATEGORY_FILTERS: readonly ServiceCategoryFilter[] = [
  SERVICE_FILTER_ALL,
  ...SERVICE_CATEGORIES,
];

export const SERVICE_DURATION_PRESETS = [
  30,
  45,
  60,
  90,
  120,
  180,
  240,
] as const;

export const SERVICE_NAME_MIN_LENGTH = 2;
export const SERVICE_NAME_MAX_LENGTH = 100;
export const SERVICE_DURATION_MAX_MINUTES = 1440;
export const SERVICE_PRICE_MAX_CENTS = MAX_PRICE_CENTS;

export interface ServiceFormValues {
  name: string;
  category: string;
  durationText: string;
  priceText: string;
}

export interface ValidatedServicePayload {
  name: string;
  category: ServiceCategory;
  duration_minutes: number;
  price_cents: number;
}

export interface ServiceFormErrors {
  name?: string;
  category?: string;
  duration_minutes?: string;
  price_cents?: string;
}

export type ServiceValidationResult =
  | {
      valid: true;
      data: ValidatedServicePayload;
      errors: ServiceFormErrors;
    }
  | {
      valid: false;
      errors: ServiceFormErrors;
    };

export function isValidServiceCategory(value: string): value is ServiceCategory {
  return (SERVICE_CATEGORIES as readonly string[]).includes(value);
}

function validateNameAndCategory(
  name: string,
  category: string
): {
  trimmedName: string;
  errors: Pick<ServiceFormErrors, 'name' | 'category'>;
} {
  const trimmedName = name.trim();
  const errors: Pick<ServiceFormErrors, 'name' | 'category'> = {};

  if (!trimmedName) {
    errors.name = 'Informe o nome do serviço.';
  } else if (trimmedName.length < SERVICE_NAME_MIN_LENGTH) {
    errors.name = 'O nome do serviço deve ter pelo menos 2 caracteres.';
  } else if (trimmedName.length > SERVICE_NAME_MAX_LENGTH) {
    errors.name = 'O nome do serviço deve ter no máximo 100 caracteres.';
  }

  if (!isValidServiceCategory(category)) {
    errors.category = 'Selecione uma categoria válida.';
  }

  return { trimmedName, errors };
}

/**
 * Validates already-parsed service payload values before persisting to SQLite.
 */
export function validateServiceData(input: {
  name: string;
  category: string;
  duration_minutes: number;
  price_cents: number;
}): ServiceValidationResult {
  const { trimmedName, errors: baseErrors } = validateNameAndCategory(
    input.name,
    input.category
  );
  const errors: ServiceFormErrors = { ...baseErrors };

  if (!Number.isInteger(input.duration_minutes) || input.duration_minutes <= 0) {
    errors.duration_minutes = 'Informe uma duração maior que zero (em minutos).';
  } else if (input.duration_minutes > SERVICE_DURATION_MAX_MINUTES) {
    errors.duration_minutes = 'A duração máxima permitida é 1440 minutos.';
  }

  if (!Number.isInteger(input.price_cents)) {
    errors.price_cents = 'Informe um preço válido.';
  } else if (input.price_cents < 0) {
    errors.price_cents = 'O preço não pode ser negativo.';
  } else if (input.price_cents > SERVICE_PRICE_MAX_CENTS) {
    errors.price_cents = 'O preço informado excede o limite permitido.';
  }

  if (Object.keys(errors).length > 0 || !isValidServiceCategory(input.category)) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      name: trimmedName,
      category: input.category,
      duration_minutes: input.duration_minutes,
      price_cents: input.price_cents,
    },
    errors: {},
  };
}

/**
 * Validates raw form fields from the service creation/editing screen and returns
 * accessible inline error messages or a normalized SQLite-ready payload.
 */
export function validateServiceForm(
  form: ServiceFormValues
): ServiceValidationResult {
  const { trimmedName, errors: baseErrors } = validateNameAndCategory(
    form.name,
    form.category
  );
  const errors: ServiceFormErrors = { ...baseErrors };

  const trimmedDuration = form.durationText.trim();
  let parsedDuration = 0;

  if (!/^-?\d+$/.test(trimmedDuration)) {
    errors.duration_minutes =
      'Informe uma duração válida em minutos (maior que zero).';
  } else {
    parsedDuration = Number(trimmedDuration);
    if (!Number.isSafeInteger(parsedDuration) || parsedDuration <= 0) {
      errors.duration_minutes = 'A duração deve ser maior que zero.';
    } else if (parsedDuration > SERVICE_DURATION_MAX_MINUTES) {
      errors.duration_minutes = 'A duração máxima permitida é 1440 minutos.';
    }
  }

  const trimmedPrice = form.priceText.trim();
  let parsedPriceCents = 0;

  if (!trimmedPrice) {
    errors.price_cents =
      'Informe o preço do serviço (use 0,00 se gratuito).';
  } else {
    const signedCents = parseSignedBrlToCents(trimmedPrice);
    if (signedCents === null) {
      errors.price_cents = 'Informe um preço válido em reais (ex.: 65,00).';
    } else if (signedCents < 0) {
      errors.price_cents = 'O preço não pode ser negativo.';
    } else if (signedCents > SERVICE_PRICE_MAX_CENTS) {
      errors.price_cents = 'O preço informado excede o limite permitido.';
    } else {
      parsedPriceCents = signedCents;
    }
  }

  if (Object.keys(errors).length > 0 || !isValidServiceCategory(form.category)) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      name: trimmedName,
      category: form.category,
      duration_minutes: parsedDuration,
      price_cents: parsedPriceCents,
    },
    errors: {},
  };
}
