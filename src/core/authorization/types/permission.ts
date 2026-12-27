import type React from 'react';
import type { FallbackMode } from '../constants/fallbacks';
import type { PermissionCode } from '../constants/permissions';

export type { FallbackMode, PermissionCode };

export interface SharedGateProps {
  /** How to render when unauthorized. Defaults to permission policy or `'hide'`. */
  fallbackMode?: FallbackMode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  fallbackRoute?: string;
  /** Custom fallback node when `fallbackMode === 'hide'`. */
  fallback?: React.ReactNode;
}
