import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SERVICE_FILTER_ALL,
  validateServiceData,
  type ServiceCategoryFilter,
  type ServiceFormErrors,
  type ValidatedServicePayload,
} from '@/domain/services/serviceSchema';
import {
  servicesRepository,
  type ServiceRecord,
} from '@/infrastructure/database';

const catalogListeners = new Set<() => void>();

/**
 * Notifies mounted catalog subscribers to reload from SQLite after mutations.
 */
export function notifyServicesCatalogChanged(): void {
  catalogListeners.forEach((listener) => {
    listener();
  });
}

/**
 * Subscribes to catalog mutation notifications and returns an unsubscribe callback.
 */
export function subscribeServicesCatalogChanges(
  listener: () => void
): () => void {
  catalogListeners.add(listener);
  return () => {
    catalogListeners.delete(listener);
  };
}

export class ServiceValidationError extends Error {
  readonly errors: ServiceFormErrors;

  constructor(errors: ServiceFormErrors, message = 'Dados do serviço inválidos.') {
    super(message);
    this.name = 'ServiceValidationError';
    this.errors = errors;
  }
}

export async function getCatalogServiceById(
  id: string
): Promise<ServiceRecord | null> {
  return servicesRepository.findById(id);
}

export async function createCatalogService(
  input: ValidatedServicePayload
): Promise<ServiceRecord> {
  const validation = validateServiceData(input);
  if (!validation.valid) {
    throw new ServiceValidationError(validation.errors);
  }

  const created = await servicesRepository.create(validation.data);
  notifyServicesCatalogChanged();
  return created;
}

export async function updateCatalogService(
  id: string,
  input: ValidatedServicePayload
): Promise<ServiceRecord> {
  const validation = validateServiceData(input);
  if (!validation.valid) {
    throw new ServiceValidationError(validation.errors);
  }

  const updated = await servicesRepository.update(id, validation.data);
  if (!updated) {
    throw new Error('Serviço não encontrado no catálogo.');
  }

  notifyServicesCatalogChanged();
  return updated;
}

export async function archiveCatalogService(id: string): Promise<boolean> {
  const archived = await servicesRepository.archive(id);
  if (archived) {
    notifyServicesCatalogChanged();
  }
  return archived;
}

export async function reactivateCatalogService(id: string): Promise<boolean> {
  const reactivated = await servicesRepository.reactivate(id);
  if (reactivated) {
    notifyServicesCatalogChanged();
  }
  return reactivated;
}

export interface UseServicesCatalogOptions {
  initialCategory?: ServiceCategoryFilter;
  initialSearch?: string;
}

export interface UseServicesCatalogResult {
  activeServices: ServiceRecord[];
  archivedServices: ServiceRecord[];
  totalActiveCount: number;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: ServiceCategoryFilter;
  setSelectedCategory: (category: ServiceCategoryFilter) => void;
  clearFilters: () => void;
  hasActiveFilters: boolean;
  isCatalogEmpty: boolean;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createService: (input: ValidatedServicePayload) => Promise<ServiceRecord>;
  updateService: (
    id: string,
    input: ValidatedServicePayload
  ) => Promise<ServiceRecord>;
  archiveService: (id: string) => Promise<boolean>;
  reactivateService: (id: string) => Promise<boolean>;
  getServiceById: (id: string) => Promise<ServiceRecord | null>;
}

/**
 * Offline-first React hook managing service catalog queries, category/search filters,
 * creation, updates, soft-archive (`active = 0`) and reactivation (`active = 1`).
 */
export function useServicesCatalog(
  options?: UseServicesCatalogOptions
): UseServicesCatalogResult {
  const [activeServices, setActiveServices] = useState<ServiceRecord[]>([]);
  const [archivedServices, setArchivedServices] = useState<ServiceRecord[]>([]);
  const [totalActiveCount, setTotalActiveCount] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>(
    options?.initialSearch ?? ''
  );
  const [selectedCategory, setSelectedCategory] =
    useState<ServiceCategoryFilter>(
      options?.initialCategory ?? SERVICE_FILTER_ALL
    );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadServices = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;

    if (isMountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const categoryFilter =
        selectedCategory === SERVICE_FILTER_ALL ? undefined : selectedCategory;

      const [matchingServices, activeCount] = await Promise.all([
        servicesRepository.list({
          category: categoryFilter,
          search: searchQuery,
        }),
        servicesRepository.countActive(),
      ]);

      if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
        return;
      }

      const nextActive: ServiceRecord[] = [];
      const nextArchived: ServiceRecord[] = [];

      for (const service of matchingServices) {
        if (service.active === 1) {
          nextActive.push(service);
        } else {
          nextArchived.push(service);
        }
      }

      setActiveServices(nextActive);
      setArchivedServices(nextArchived);
      setTotalActiveCount(activeCount);
      setError(null);
    } catch (err) {
      if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o catálogo de serviços.';
      setError(message);
    } finally {
      if (isMountedRef.current && currentRequestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  useEffect(() => {
    return subscribeServicesCatalogChanges(() => {
      void loadServices();
    });
  }, [loadServices]);

  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategory(SERVICE_FILTER_ALL);
  }, []);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== SERVICE_FILTER_ALL;

  const isCatalogEmpty =
    !isLoading && error === null && totalActiveCount === 0 && !hasActiveFilters;

  return {
    activeServices,
    archivedServices,
    totalActiveCount,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    clearFilters,
    hasActiveFilters,
    isCatalogEmpty,
    isLoading,
    error,
    refresh: loadServices,
    createService: createCatalogService,
    updateService: updateCatalogService,
    archiveService: archiveCatalogService,
    reactivateService: reactivateCatalogService,
    getServiceById: getCatalogServiceById,
  };
}
