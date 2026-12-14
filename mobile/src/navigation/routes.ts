export interface TabRouteConfig {
  name: 'index' | 'add' | 'profile';
  title: string;
  accessibilityLabel: string;
}

export interface SecondaryStackRouteConfig {
  name:
    | 'appointment/[id]'
    | 'services/index'
    | 'services/[id]'
    | 'clients/index'
    | 'clients/[id]'
    | 'profile/edit';
  title: string;
}

export const TAB_ROUTES: readonly TabRouteConfig[] = [
  {
    name: 'index',
    title: 'Agenda',
    accessibilityLabel: 'Aba Agenda',
  },
  {
    name: 'add',
    title: 'Adicionar',
    accessibilityLabel: 'Aba Adicionar',
  },
  {
    name: 'profile',
    title: 'Perfil',
    accessibilityLabel: 'Aba Perfil',
  },
] as const;

export const SECONDARY_STACK_ROUTES: readonly SecondaryStackRouteConfig[] = [
  {
    name: 'appointment/[id]',
    title: 'Detalhes do agendamento',
  },
  {
    name: 'services/index',
    title: 'Catálogo de serviços',
  },
  {
    name: 'services/[id]',
    title: 'Serviço',
  },
  {
    name: 'clients/index',
    title: 'Clientes',
  },
  {
    name: 'clients/[id]',
    title: 'Ficha da cliente',
  },
  {
    name: 'profile/edit',
    title: 'Configurações do perfil',
  },
] as const;
