import React, { createContext, useContext } from 'react';
import {
  getTypographyStyle,
  resolveFontFamily,
  type FontFamilyKey,
  type TypographyToken,
} from './tokens';
import type { TextStyle } from 'react-native';

interface FontContextValue {
  usingFallback: boolean;
}

const FontFallbackContext = createContext<FontContextValue>({
  usingFallback: false,
});

export interface FontFallbackProviderProps {
  usingFallback: boolean;
  children: React.ReactNode;
}

export function FontFallbackProvider({
  usingFallback,
  children,
}: FontFallbackProviderProps): React.ReactElement {
  return (
    <FontFallbackContext.Provider value={{ usingFallback }}>
      {children}
    </FontFallbackContext.Provider>
  );
}

export function useFontFallback(): FontContextValue {
  return useContext(FontFallbackContext);
}

export function useAuraTypography(token: TypographyToken): TextStyle {
  const { usingFallback } = useFontFallback();
  return getTypographyStyle(token, usingFallback);
}

export function useAuraFontFamily(familyKey: FontFamilyKey): string {
  const { usingFallback } = useFontFallback();
  return resolveFontFamily(familyKey, usingFallback);
}
