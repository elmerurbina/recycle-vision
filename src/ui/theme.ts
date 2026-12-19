import type { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from 'nativewind';
import type { ComponentProps } from 'react';

import type { Material, Recyclability } from '../domain/types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Same values as global.css, for places that need a colour in code (icons, navigation). */
const LIGHT = {
  bg: '#F4F8F3',
  card: '#FFFFFF',
  ink: '#15241A',
  muted: '#4B5D50',
  line: '#D3DFD5',
  primary: '#1B7A3D',
  onPrimary: '#FFFFFF',
  danger: '#B3261E',
  warn: '#8A5300',
};
const DARK: typeof LIGHT = {
  bg: '#101812',
  card: '#1A251D',
  ink: '#EAF3EC',
  muted: '#A9BBAD',
  line: '#324237',
  primary: '#6FD48F',
  onPrimary: '#0B1A10',
  danger: '#FFB4AB',
  warn: '#FFC370',
};

export function useColors() {
  return useColorScheme().colorScheme === 'dark' ? DARK : LIGHT;
}

/** Materials always show an icon and a name too, so colour is never the only cue. */
export const MATERIAL_STYLE: Record<Material, { icon: IconName; color: string }> = {
  PLASTIC: { icon: 'water', color: '#B45309' },
  PAPER: { icon: 'newspaper', color: '#1D5FBF' },
  GLASS: { icon: 'wine', color: '#0F766E' },
  METAL: { icon: 'magnet', color: '#59616E' },
  ORGANIC: { icon: 'nutrition', color: '#3F7D20' },
};

export const RECYCLABILITY_STYLE: Record<Recyclability, { icon: IconName; tone: 'primary' | 'warn' | 'danger' | 'muted' }> = {
  recyclable: { icon: 'checkmark-circle', tone: 'primary' },
  conditional: { icon: 'alert-circle', tone: 'warn' },
  not_accepted: { icon: 'close-circle', tone: 'danger' },
  unknown: { icon: 'help-circle', tone: 'muted' },
};
