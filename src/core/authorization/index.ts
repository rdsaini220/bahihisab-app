export {
  PERMISSIONS,
  ROLE_DEFAULT_PERMISSIONS,
  formatShopRoleLabel,
  type PermissionCode,
} from './constants/permissions';
export { PERMISSION_FALLBACKS, getPermissionFallback } from './constants/fallbacks';
export { checkShopPermission, useCan, useCanAny, useIsShopOwner } from './hooks/useCan';
export { Can, CanAny, Cannot } from './components/Can';
export { AccessDeniedState } from './components/AccessDeniedState';
export { UnauthorizedWrapper } from './components/UnauthorizedWrapper';
export type { FallbackMode, SharedGateProps } from './types/permission';
