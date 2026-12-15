import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Stack, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuraButton, AuraCard, StatusBadge } from '@/components/ui';
import { SERVICE_CATEGORY_FILTERS } from '@/domain/services/serviceSchema';
import {
  formatCentsToBrl,
  formatDurationMinutes,
} from '@/domain/utils/currency';
import { useServicesCatalog } from '@/features/services/useServicesCatalog';
import type { ServiceRecord } from '@/infrastructure/database';
import { useAuraTypography } from '@/theme/FontContext';
import { colors, radii, spacing, touchTargets } from '@/theme/tokens';

export default function ServicesCatalogScreen(): React.ReactElement {
  const {
    activeServices,
    archivedServices,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    clearFilters,
    isCatalogEmpty,
    isLoading,
    error,
    refresh,
    reactivateService,
  } = useServicesCatalog();

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);

  const titleLgStyle = useAuraTypography('titleLg');
  const titleMdStyle = useAuraTypography('titleMd');
  const bodyMdStyle = useAuraTypography('bodyMd');
  const labelLgStyle = useAuraTypography('labelLg');
  const monoMdStyle = useAuraTypography('monoMd');

  const navigateToCreate = () => {
    router.push({ pathname: '/services/[id]', params: { id: 'new' } });
  };

  const navigateToEdit = (serviceId: string) => {
    router.push({ pathname: '/services/[id]', params: { id: serviceId } });
  };

  const handleReactivate = async (service: ServiceRecord) => {
    setReactivatingId(service.id);
    try {
      await reactivateService(service.id);
    } finally {
      setReactivatingId((current) => (current === service.id ? null : current));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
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
            Catálogo de serviços
          </Text>
        </View>

        <AuraButton
          label="Novo"
          variant="primary"
          testID="new-service-button"
          accessibilityLabel="Novo serviço"
          onPress={navigateToCreate}
          leftIcon={
            <MaterialIcons
              name="add"
              size={18}
              color={colors.light.onPrimary}
            />
          }
          style={styles.newButton}
        />
      </View>

      <View style={styles.controlsSection}>
        <View
          style={[
            styles.searchContainer,
            isSearchFocused && styles.searchContainerFocused,
          ]}
        >
          <MaterialIcons
            name="search"
            size={20}
            color={
              isSearchFocused
                ? colors.light.primary
                : colors.light.onSurfaceVariant
            }
          />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            placeholder="Buscar procedimento..."
            placeholderTextColor={colors.light.outline}
            accessibilityLabel="Buscar procedimento"
            returnKeyType="search"
            style={[bodyMdStyle, styles.searchInput]}
            testID="services-search-input"
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Limpar busca"
              style={styles.clearSearchButton}
            >
              <MaterialIcons
                name="close"
                size={18}
                color={colors.light.onSurfaceVariant}
              />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {SERVICE_CATEGORY_FILTERS.map((category) => (
            <AuraButton
              key={category}
              label={category}
              variant="chip"
              selected={selectedCategory === category}
              onPress={() => setSelectedCategory(category)}
              testID={`category-chip-${category}`}
            />
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {isLoading ? (
          <View style={styles.loadingState} accessibilityRole="progressbar">
            <ActivityIndicator size="small" color={colors.light.primary} />
            <Text style={[bodyMdStyle, styles.mutedText]}>
              Carregando catálogo...
            </Text>
          </View>
        ) : null}

        {!isLoading && error !== null ? (
          <AuraCard variant="tonal" style={styles.emptyCard}>
            <Text style={[titleMdStyle, styles.errorTitle]}>
              Não foi possível carregar os serviços
            </Text>
            <Text style={[bodyMdStyle, styles.mutedText]}>{error}</Text>
            <AuraButton
              label="Tentar novamente"
              variant="secondary"
              onPress={() => {
                void refresh();
              }}
            />
          </AuraCard>
        ) : null}

        {!isLoading && error === null && isCatalogEmpty ? (
          <AuraCard
            variant="tonal"
            style={styles.emptyCard}
            testID="services-empty-initial"
          >
            <View style={styles.emptyIconCircle}>
              <MaterialIcons
                name="spa"
                size={26}
                color={colors.light.primary}
              />
            </View>
            <Text style={[titleMdStyle, styles.emptyTitle]}>
              Seu catálogo ainda está vazio
            </Text>
            <Text style={[bodyMdStyle, styles.emptySubtitle]}>
              Cadastre seus procedimentos com duração padrão e preço em reais
              para agilizar os atendimentos no estúdio.
            </Text>
            <AuraButton
              label="+ Cadastrar primeiro serviço"
              variant="primary"
              fullWidth
              onPress={navigateToCreate}
              testID="empty-register-first-service"
            />
          </AuraCard>
        ) : null}

        {!isLoading &&
        error === null &&
        !isCatalogEmpty &&
        activeServices.length === 0 ? (
          <AuraCard
            variant="tonal"
            style={styles.emptyCard}
            testID="services-empty-filtered"
          >
            <View style={styles.emptyIconCircle}>
              <MaterialIcons
                name="search-off"
                size={26}
                color={colors.light.secondary}
              />
            </View>
            <Text style={[titleMdStyle, styles.emptyTitle]}>
              Nenhum procedimento encontrado
            </Text>
            <Text style={[bodyMdStyle, styles.emptySubtitle]}>
              Não há serviços ativos para os filtros selecionados no momento.
            </Text>
            <AuraButton
              label="Limpar filtros"
              variant="secondary"
              onPress={clearFilters}
              testID="clear-services-filters"
            />
          </AuraCard>
        ) : null}

        {!isLoading && error === null && activeServices.length > 0 ? (
          <View style={styles.cardsColumn}>
            {activeServices.map((service) => (
              <AuraCard
                key={service.id}
                variant="elevated"
                onPress={() => navigateToEdit(service.id)}
                accessibilityLabel={`${service.name}, ${service.category}, ${formatDurationMinutes(service.duration_minutes)}, ${formatCentsToBrl(service.price_cents)}`}
                testID={`service-card-${service.id}`}
                style={styles.serviceCard}
              >
                <View style={styles.serviceCardRow}>
                  <View style={styles.serviceInfoColumn}>
                    <Text
                      numberOfLines={2}
                      style={[titleMdStyle, styles.serviceName]}
                    >
                      {service.name}
                    </Text>
                    <StatusBadge
                      label={service.category}
                      variant="category"
                      style={styles.categoryBadge}
                    />
                  </View>

                  <View style={styles.serviceMetricsColumn}>
                    <Text
                      style={[monoMdStyle, styles.serviceMetricsText]}
                      testID={`service-metrics-${service.id}`}
                    >
                      {formatDurationMinutes(service.duration_minutes)} ·{' '}
                      {formatCentsToBrl(service.price_cents)}
                    </Text>
                    <MaterialIcons
                      name="chevron-right"
                      size={20}
                      color={colors.light.outline}
                    />
                  </View>
                </View>
              </AuraCard>
            ))}
          </View>
        ) : null}

        {!isLoading && error === null && archivedServices.length > 0 ? (
          <View style={styles.archivedSection}>
            <Pressable
              onPress={() => setShowArchived((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel={`Serviços arquivados (${archivedServices.length})`}
              accessibilityState={{ expanded: showArchived }}
              testID="toggle-archived-services"
              style={({ pressed }) => [
                styles.archivedHeader,
                pressed && styles.archivedHeaderPressed,
              ]}
            >
              <View style={styles.archivedHeaderTitleRow}>
                <Text style={[labelLgStyle, styles.archivedTitle]}>
                  Serviços arquivados
                </Text>
                <View style={styles.archivedCountPill}>
                  <Text style={[monoMdStyle, styles.archivedCountText]}>
                    {archivedServices.length}
                  </Text>
                </View>
              </View>
              <MaterialIcons
                name={showArchived ? 'expand-less' : 'expand-more'}
                size={22}
                color={colors.light.onSurfaceVariant}
              />
            </Pressable>

            {showArchived ? (
              <View style={styles.cardsColumn}>
                {archivedServices.map((service) => (
                  <AuraCard
                    key={service.id}
                    variant="tonal"
                    style={styles.archivedCard}
                    testID={`archived-service-card-${service.id}`}
                  >
                    <View style={styles.archivedCardTop}>
                      <Pressable
                        onPress={() => navigateToEdit(service.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Editar serviço arquivado ${service.name}`}
                        style={styles.archivedInfoPressable}
                      >
                        <Text
                          numberOfLines={2}
                          style={[titleMdStyle, styles.archivedServiceName]}
                        >
                          {service.name}
                        </Text>
                        <View style={styles.archivedMetaRow}>
                          <StatusBadge
                            label={service.category}
                            variant="rose"
                          />
                          <Text
                            style={[monoMdStyle, styles.archivedMetricsText]}
                          >
                            {formatDurationMinutes(service.duration_minutes)} ·{' '}
                            {formatCentsToBrl(service.price_cents)}
                          </Text>
                        </View>
                      </Pressable>

                      <AuraButton
                        label="Reativar"
                        variant="secondary"
                        loading={reactivatingId === service.id}
                        onPress={() => {
                          void handleReactivate(service);
                        }}
                        accessibilityLabel={`Reativar ${service.name}`}
                        testID={`reactivate-service-${service.id}`}
                        style={styles.reactivateButton}
                      />
                    </View>
                  </AuraCard>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterSm,
    paddingBottom: spacing.gutterSm,
    gap: spacing.gutterSm,
  },
  topBarLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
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
  newButton: {
    paddingHorizontal: spacing.gutterMd,
  },
  controlsSection: {
    paddingHorizontal: spacing.pageMargin,
    paddingBottom: spacing.gutterSm,
    gap: spacing.gutterSm + 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchTargets.buttonMinHeight,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.light.outlineVariant,
    backgroundColor: colors.light.surfaceContainerLowest,
    paddingHorizontal: spacing.gutterMd,
    gap: spacing.gutterSm,
  },
  searchContainerFocused: {
    borderColor: colors.light.primary,
    backgroundColor: colors.light.surfaceContainerLowest,
  },
  searchInput: {
    flex: 1,
    color: colors.light.ink,
    paddingVertical: spacing.gutterSm,
  },
  clearSearchButton: {
    minHeight: 32,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    paddingVertical: spacing.gutterXs,
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterSm,
    paddingBottom: spacing.gutterXl,
    gap: spacing.gutterMd,
  },
  loadingState: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.gutterLg,
    gap: spacing.gutterSm,
  },
  mutedText: {
    color: colors.light.onSurfaceVariant,
  },
  errorTitle: {
    color: colors.semantic.error,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.gutterLg,
    gap: spacing.gutterSm + 2,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: radii.full,
    backgroundColor: colors.pastel.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: colors.light.ink,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: colors.light.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: spacing.gutterXs,
  },
  cardsColumn: {
    gap: spacing.gutterSm + 4,
  },
  serviceCard: {
    paddingVertical: spacing.gutterMd,
    paddingHorizontal: spacing.gutterMd,
  },
  serviceCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  serviceInfoColumn: {
    flex: 1,
    gap: spacing.gutterSm,
  },
  serviceName: {
    color: colors.light.ink,
  },
  categoryBadge: {
    marginTop: 0,
  },
  serviceMetricsColumn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  serviceMetricsText: {
    color: colors.light.primary,
    textAlign: 'right',
  },
  archivedSection: {
    marginTop: spacing.gutterSm,
    gap: spacing.gutterSm,
  },
  archivedHeader: {
    minHeight: touchTargets.buttonMinHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterSm,
    borderRadius: radii.md,
    backgroundColor: colors.light.surfaceContainer,
  },
  archivedHeaderPressed: {
    backgroundColor: colors.light.surfaceContainerHigh,
  },
  archivedHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  archivedTitle: {
    color: colors.light.onSurfaceVariant,
  },
  archivedCountPill: {
    paddingHorizontal: spacing.gutterSm,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: colors.light.surfaceContainerLowest,
  },
  archivedCountText: {
    color: colors.light.onSurfaceVariant,
  },
  archivedCard: {
    borderColor: colors.light.outlineVariant,
  },
  archivedCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  archivedInfoPressable: {
    flex: 1,
    gap: spacing.gutterSm,
  },
  archivedServiceName: {
    color: colors.light.onSurfaceVariant,
  },
  archivedMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  archivedMetricsText: {
    color: colors.light.onSurfaceVariant,
  },
  reactivateButton: {
    paddingHorizontal: spacing.gutterMd,
  },
});
