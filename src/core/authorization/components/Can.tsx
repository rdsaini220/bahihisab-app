import React, { memo } from 'react';
import { PERMISSION_FALLBACKS } from '../constants/fallbacks';
import { useCan, useCanAny } from '../hooks/useCan';
import type { FallbackMode, PermissionCode, SharedGateProps } from '../types/permission';
import { UnauthorizedWrapper } from './UnauthorizedWrapper';

interface CanProps extends SharedGateProps {
  I: PermissionCode;
  children: React.ReactNode;
}

export const Can: React.FC<CanProps> = memo(
  ({ I, children, fallbackMode, fallbackTitle, fallbackMessage, fallbackRoute, fallback }) => {
    const allowed = useCan(I);
    if (allowed) return <>{children}</>;

    const policy = PERMISSION_FALLBACKS[I];
    return (
      <UnauthorizedWrapper
        fallbackMode={fallbackMode ?? policy?.mode ?? 'hide'}
        fallbackTitle={fallbackTitle ?? policy?.title}
        fallbackMessage={fallbackMessage ?? policy?.message}
        fallbackRoute={fallbackRoute ?? policy?.route}
        fallback={fallback}>
        {children}
      </UnauthorizedWrapper>
    );
  }
);

Can.displayName = 'Can';

interface CanAnyProps extends SharedGateProps {
  I: readonly PermissionCode[];
  children: React.ReactNode;
}

export const CanAny: React.FC<CanAnyProps> = memo(
  ({ I, children, fallbackMode, fallbackTitle, fallbackMessage, fallbackRoute, fallback }) => {
    const allowed = useCanAny(I);
    if (allowed) return <>{children}</>;

    const matched = I.find((code) => PERMISSION_FALLBACKS[code]);
    const policy = matched ? PERMISSION_FALLBACKS[matched] : undefined;
    const mode: FallbackMode = fallbackMode ?? policy?.mode ?? 'hide';

    return (
      <UnauthorizedWrapper
        fallbackMode={mode}
        fallbackTitle={fallbackTitle ?? policy?.title}
        fallbackMessage={fallbackMessage ?? policy?.message}
        fallbackRoute={fallbackRoute ?? policy?.route}
        fallback={fallback}>
        {children}
      </UnauthorizedWrapper>
    );
  }
);

CanAny.displayName = 'CanAny';

interface CannotProps {
  I: PermissionCode;
  children: React.ReactNode;
}

export const Cannot: React.FC<CannotProps> = memo(({ I, children }) => {
  const allowed = useCan(I);
  return allowed ? null : <>{children}</>;
});

Cannot.displayName = 'Cannot';
