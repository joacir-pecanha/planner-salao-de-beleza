import React from 'react';
import { Tabs } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_ROUTES } from '@/navigation/routes';
import { useAuraFontFamily } from '@/theme/FontContext';
import { colors, radii, touchTargets } from '@/theme/tokens';

const [AGENDA_TAB, ADD_TAB, PROFILE_TAB] = TAB_ROUTES;

export default function TabsLayout(): React.ReactElement {
  const insets = useSafeAreaInsets();
  const labelFontFamily = useAuraFontFamily('headingSemiBold');
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.light.primary,
        tabBarInactiveTintColor: colors.light.onSurfaceVariant,
        tabBarActiveBackgroundColor: colors.pastel.lavenderSoft,
        tabBarStyle: {
          backgroundColor: colors.light.surfaceContainerLowest,
          borderTopColor: colors.light.outlineVariant,
          borderTopWidth: 1,
          height: 60 + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset,
          paddingHorizontal: 8,
        },
        tabBarItemStyle: {
          minHeight: touchTargets.tabBarItemMinHeight,
          minWidth: touchTargets.tabBarItemMinWidth,
          borderRadius: radii.md,
          justifyContent: 'center',
          alignItems: 'center',
        },
        tabBarLabelStyle: {
          fontFamily: labelFontFamily,
          fontSize: 12,
          lineHeight: 16,
          letterSpacing: 0.2,
        },
      }}
    >
      <Tabs.Screen
        name={AGENDA_TAB.name}
        options={{
          title: AGENDA_TAB.title,
          tabBarAccessibilityLabel: AGENDA_TAB.accessibilityLabel,
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons
              name="calendar-today"
              size={size}
              color={typeof color === 'string' ? color : colors.light.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name={ADD_TAB.name}
        options={{
          title: ADD_TAB.title,
          tabBarAccessibilityLabel: ADD_TAB.accessibilityLabel,
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialIcons
              name={focused ? 'add-circle' : 'add-circle-outline'}
              size={size}
              color={typeof color === 'string' ? color : colors.light.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name={PROFILE_TAB.name}
        options={{
          title: PROFILE_TAB.title,
          tabBarAccessibilityLabel: PROFILE_TAB.accessibilityLabel,
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialIcons
              name={focused ? 'person' : 'person-outline'}
              size={size}
              color={typeof color === 'string' ? color : colors.light.primary}
            />
          ),
        }}
      />
    </Tabs>
  );
}
