import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuraButton, AuraCard, StatusBadge } from '@/components/ui';
import {
  SERVICE_DURATION_PRESETS,
  validateServiceForm,
  type ServiceFormErrors,
} from '@/domain/services/serviceSchema';
import {
  formatCentsToBrl,
  formatCentsToInput,
  formatDurationMinutes,
  parseBrlToCents,
  sanitizePriceInput,
} from '@/domain/utils/currency';
import {
  ServiceValidationError,
  archiveCatalogService,
  createCatalogService,
  getCatalogServiceById,
  reactivateCatalogService,
  updateCatalogService,
} from '@/features/services/useServicesCatalog';
import {
  SERVICE_CATEGORIES,
  type ServiceCategory,
  type ServiceRecord,
} from '@/infrastructure/database';
import { useAuraTypography } from '@/theme/FontContext';
import { colors, radii, spacing, touchTargets } from '@/theme/tokens';

function resolveRouteId(param?: string | string[]): string {
  if (Array.isArray(param)) {
    return param[0] ?? 'new';
  }
  return param ?? 'new';
}

export default function ServiceFormScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const resolvedId = resolveRouteId(params.id);
  const isCreateMode = resolvedId === 'new' || resolvedId.trim().length === 0;

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('Cabelo');
  const [durationText, setDurationText] = useState('60');
  const [priceText, setPriceText] = useState('');
  const [errors, setErrors] = useState<ServiceFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [existingService, setExistingService] = useState<ServiceRecord | null>(
    null
  );
  const [isLoadingService, setIsLoadingService] = useState(!isCreateMode);
  const [notFound, setNotFound] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTogglingArchive, setIsTogglingArchive] = useState(false);

  const titleLgStyle = useAuraTypography('titleLg');
  const titleMdStyle = useAuraTypography('titleMd');
  const bodyMdStyle = useAuraTypography('bodyMd');
  const labelLgStyle = useAuraTypography('labelLg');
  const labelSmStyle = useAuraTypography('labelSm');
  const monoMdStyle = useAuraTypography('monoMd');

  useEffect(() => {
    let isMounted = true;

    if (isCreateMode) {
      setExistingService(null);
      setNotFound(false);
      setIsLoadingService(false);
      return () => {
        isMounted = false;
      };
    }

    setIsLoadingService(true);
    setNotFound(false);
    setSubmitError(null);

    getCatalogServiceById(resolvedId)
      .then((service) => {
        if (!isMounted) {
          return;
        }
        if (!service) {
          setNotFound(true);
          setExistingService(null);
          return;
        }
        setExistingService(service);
        setName(service.name);
        setCategory(service.category);
        setDurationText(String(service.duration_minutes));
        setPriceText(formatCentsToInput(service.price_cents));
      })
      .catch((err: unknown) => {
        if (!isMounted) {
          return;
        }
        setSubmitError(
          err instanceof Error
            ? err.message
            : 'Erro ao carregar os dados do serviço.'
        );
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingService(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isCreateMode, resolvedId]);

  const clearFieldError = (field: keyof ServiceFormErrors) => {
    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleDurationChange = (text: string) => {
    const sanitized = text.replace(/[^\d-]/g, '');
    setDurationText(sanitized);
    clearFieldError('duration_minutes');
  };

  const handleSelectPresetDuration = (minutes: number) => {
    setDurationText(String(minutes));
    clearFieldError('duration_minutes');
  };

  const handlePriceChange = (text: string) => {
    setPriceText(sanitizePriceInput(text));
    clearFieldError('price_cents');
  };

  const handlePriceBlur = () => {
    const parsed = parseBrlToCents(priceText);
    if (parsed !== null) {
      setPriceText(formatCentsToInput(parsed));
    }
  };

  const handleSave = async () => {
    setSubmitError(null);
    const validation = validateServiceForm({
      name,
      category,
      durationText,
      priceText,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      if (isCreateMode) {
        await createCatalogService(validation.data);
      } else if (existingService) {
        await updateCatalogService(existingService.id, validation.data);
      }
      router.back();
    } catch (err) {
      if (err instanceof ServiceValidationError) {
        setErrors(err.errors);
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : 'Não foi possível salvar o serviço.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!existingService) {
      return;
    }

    setSubmitError(null);
    setIsTogglingArchive(true);

    try {
      if (existingService.active === 1) {
        await archiveCatalogService(existingService.id);
      } else {
        await reactivateCatalogService(existingService.id);
      }
      router.back();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o status do serviço.'
      );
    } finally {
      setIsTogglingArchive(false);
    }
  };

  const parsedDurationNumber = /^\d+$/.test(durationText.trim())
    ? Number(durationText.trim())
    : null;
  const parsedPricePreview = parseBrlToCents(priceText);
  const showLiveSummary =
    parsedDurationNumber !== null &&
    parsedDurationNumber > 0 &&
    parsedPricePreview !== null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.backButtonPressed,
          ]}
        >
          <MaterialIcons
            name="arrow-back"
            size={22}
            color={colors.light.ink}
          />
        </Pressable>

        <Text numberOfLines={1} style={[titleLgStyle, styles.screenTitle]}>
          {isCreateMode ? 'Novo serviço' : 'Editar serviço'}
        </Text>

        {!isCreateMode && existingService && existingService.active === 0 ? (
          <StatusBadge label="Arquivado" variant="rose" />
        ) : null}
      </View>

      {isLoadingService ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={colors.light.primary} />
          <Text style={[bodyMdStyle, styles.mutedText]}>
            Carregando procedimento...
          </Text>
        </View>
      ) : notFound ? (
        <View style={styles.notFoundWrapper}>
          <AuraCard variant="tonal" style={styles.notFoundCard}>
            <Text style={[titleMdStyle, styles.notFoundTitle]}>
              Procedimento não encontrado
            </Text>
            <Text style={[bodyMdStyle, styles.mutedText]}>
              Este serviço não está disponível no banco local.
            </Text>
            <AuraButton
              label="Voltar ao catálogo"
              variant="primary"
              fullWidth
              onPress={() => router.back()}
            />
          </AuraCard>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.formContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {submitError ? (
              <View
                style={styles.bannerError}
                accessibilityRole="alert"
                testID="service-submit-error"
              >
                <Text style={[bodyMdStyle, styles.bannerErrorText]}>
                  {submitError}
                </Text>
              </View>
            ) : null}

            <AuraCard variant="elevated" style={styles.sectionCard}>
              <View style={styles.fieldGroup}>
                <Text style={[labelLgStyle, styles.fieldLabel]}>
                  Nome do serviço
                </Text>
                <TextInput
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    clearFieldError('name');
                  }}
                  placeholder="Ex.: Design de Sobrancelhas com Henna"
                  placeholderTextColor={colors.light.outline}
                  accessibilityLabel="Nome do serviço"
                  testID="service-name-input"
                  style={[
                    bodyMdStyle,
                    styles.textInput,
                    errors.name ? styles.inputError : null,
                  ]}
                />
                {errors.name ? (
                  <Text
                    style={[labelSmStyle, styles.errorText]}
                    accessibilityRole="alert"
                    testID="service-name-error"
                  >
                    {errors.name}
                  </Text>
                ) : (
                  <Text style={[labelSmStyle, styles.hintText]}>
                    Obrigatório (mínimo de 2 caracteres).
                  </Text>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[labelLgStyle, styles.fieldLabel]}>Categoria</Text>
                <View style={styles.wrapChips}>
                  {SERVICE_CATEGORIES.map((item) => (
                    <AuraButton
                      key={item}
                      label={item}
                      variant="chip"
                      selected={category === item}
                      onPress={() => {
                        setCategory(item);
                        clearFieldError('category');
                      }}
                      testID={`form-category-${item}`}
                    />
                  ))}
                </View>
                {errors.category ? (
                  <Text
                    style={[labelSmStyle, styles.errorText]}
                    accessibilityRole="alert"
                    testID="service-category-error"
                  >
                    {errors.category}
                  </Text>
                ) : null}
              </View>
            </AuraCard>

            <AuraCard variant="elevated" style={styles.sectionCard}>
              <View style={styles.fieldGroup}>
                <Text style={[labelLgStyle, styles.fieldLabel]}>
                  Duração padrão (min)
                </Text>
                <View style={styles.wrapChips}>
                  {SERVICE_DURATION_PRESETS.map((preset) => (
                    <AuraButton
                      key={preset}
                      label={formatDurationMinutes(preset)}
                      variant="chip"
                      selected={parsedDurationNumber === preset}
                      onPress={() => handleSelectPresetDuration(preset)}
                      testID={`duration-preset-${preset}`}
                    />
                  ))}
                </View>

                <View
                  style={[
                    styles.inputWithAdornment,
                    errors.duration_minutes ? styles.inputError : null,
                  ]}
                >
                  <TextInput
                    value={durationText}
                    onChangeText={handleDurationChange}
                    keyboardType="number-pad"
                    placeholder="60"
                    placeholderTextColor={colors.light.outline}
                    accessibilityLabel="Duração personalizada em minutos"
                    testID="service-duration-input"
                    style={[monoMdStyle, styles.adornedInput]}
                  />
                  <Text style={[monoMdStyle, styles.adornmentText]}>min</Text>
                </View>

                {errors.duration_minutes ? (
                  <Text
                    style={[labelSmStyle, styles.errorText]}
                    accessibilityRole="alert"
                    testID="service-duration-error"
                  >
                    {errors.duration_minutes}
                  </Text>
                ) : (
                  <Text style={[labelSmStyle, styles.hintText]}>
                    Escolha um atalho acima ou informe qualquer duração maior que
                    0.
                  </Text>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[labelLgStyle, styles.fieldLabel]}>
                  Preço (R$)
                </Text>
                <View
                  style={[
                    styles.inputWithAdornment,
                    errors.price_cents ? styles.inputError : null,
                  ]}
                >
                  <Text style={[monoMdStyle, styles.adornmentPrefix]}>R$</Text>
                  <TextInput
                    value={priceText}
                    onChangeText={handlePriceChange}
                    onBlur={handlePriceBlur}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    placeholderTextColor={colors.light.outline}
                    accessibilityLabel="Preço em reais"
                    testID="service-price-input"
                    style={[monoMdStyle, styles.adornedInput]}
                  />
                </View>

                {errors.price_cents ? (
                  <Text
                    style={[labelSmStyle, styles.errorText]}
                    accessibilityRole="alert"
                    testID="service-price-error"
                  >
                    {errors.price_cents}
                  </Text>
                ) : (
                  <Text style={[labelSmStyle, styles.hintText]}>
                    Alterar o preço no catálogo não modifica atendimentos já
                    registrados.
                  </Text>
                )}
              </View>

              {showLiveSummary ? (
                <View style={styles.liveSummaryBox}>
                  <Text style={[labelSmStyle, styles.liveSummaryLabel]}>
                    Prévia no catálogo
                  </Text>
                  <Text
                    style={[monoMdStyle, styles.liveSummaryValue]}
                    testID="service-live-summary"
                  >
                    {formatDurationMinutes(parsedDurationNumber)} ·{' '}
                    {formatCentsToBrl(parsedPricePreview)}
                  </Text>
                </View>
              ) : null}
            </AuraCard>

            <View style={styles.actionsColumn}>
              <AuraButton
                label="Salvar serviço"
                variant="primary"
                fullWidth
                loading={isSubmitting}
                disabled={isTogglingArchive}
                onPress={() => {
                  void handleSave();
                }}
                testID="save-service-button"
              />

              {!isCreateMode && existingService ? (
                existingService.active === 1 ? (
                  <View style={styles.archiveActionBlock}>
                    <AuraButton
                      label="Arquivar serviço"
                      variant="destructive"
                      fullWidth
                      loading={isTogglingArchive}
                      disabled={isSubmitting}
                      onPress={() => {
                        void handleArchiveToggle();
                      }}
                      testID="archive-service-button"
                    />
                    <Text style={[labelSmStyle, styles.archiveHintText]}>
                      Serviços arquivados saem da tela de novo atendimento, mas
                      preservam integralmente o histórico financeiro.
                    </Text>
                  </View>
                ) : (
                  <AuraButton
                    label="Reativar serviço"
                    variant="secondary"
                    fullWidth
                    loading={isTogglingArchive}
                    disabled={isSubmitting}
                    onPress={() => {
                      void handleArchiveToggle();
                    }}
                    testID="reactivate-service-button"
                  />
                )
              ) : null}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterSm,
    paddingBottom: spacing.gutterSm,
    gap: spacing.gutterSm,
  },
  backButton: {
    minHeight: touchTargets.buttonMinHeight,
    minWidth: touchTargets.buttonMinHeight,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light.surfaceContainerLow,
  },
  backButtonPressed: {
    backgroundColor: colors.light.surfaceContainer,
  },
  screenTitle: {
    flex: 1,
    color: colors.light.ink,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterSm,
  },
  notFoundWrapper: {
    padding: spacing.pageMargin,
  },
  notFoundCard: {
    gap: spacing.gutterSm,
  },
  notFoundTitle: {
    color: colors.light.ink,
  },
  mutedText: {
    color: colors.light.onSurfaceVariant,
  },
  formContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterSm,
    paddingBottom: spacing.gutterXl,
    gap: spacing.gutterMd,
  },
  bannerError: {
    backgroundColor: colors.semantic.errorContainer,
    borderRadius: radii.md,
    padding: spacing.gutterMd,
  },
  bannerErrorText: {
    color: colors.semantic.onErrorContainer,
  },
  sectionCard: {
    gap: spacing.gutterMd,
  },
  fieldGroup: {
    gap: spacing.gutterSm,
  },
  fieldLabel: {
    color: colors.light.ink,
  },
  textInput: {
    minHeight: touchTargets.buttonMinHeight,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.light.outlineVariant,
    backgroundColor: colors.light.surfaceContainerLowest,
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterSm,
    color: colors.light.ink,
  },
  inputWithAdornment: {
    minHeight: touchTargets.buttonMinHeight,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.light.outlineVariant,
    backgroundColor: colors.light.surfaceContainerLowest,
    paddingHorizontal: spacing.gutterMd,
    gap: spacing.gutterSm,
  },
  adornedInput: {
    flex: 1,
    minHeight: touchTargets.buttonMinHeight,
    color: colors.light.ink,
    paddingVertical: spacing.gutterSm,
  },
  adornmentPrefix: {
    color: colors.light.primary,
  },
  adornmentText: {
    color: colors.light.onSurfaceVariant,
  },
  inputError: {
    borderColor: colors.semantic.error,
  },
  errorText: {
    color: colors.semantic.error,
  },
  hintText: {
    color: colors.light.onSurfaceVariant,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gutterSm,
  },
  liveSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.light.surfaceContainerLow,
    borderRadius: radii.md,
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterSm + 2,
  },
  liveSummaryLabel: {
    color: colors.light.onSurfaceVariant,
  },
  liveSummaryValue: {
    color: colors.light.primary,
  },
  actionsColumn: {
    gap: spacing.gutterMd,
    marginTop: spacing.gutterXs,
  },
  archiveActionBlock: {
    gap: spacing.gutterXs,
  },
  archiveHintText: {
    color: colors.light.onSurfaceVariant,
    textAlign: 'center',
  },
});
