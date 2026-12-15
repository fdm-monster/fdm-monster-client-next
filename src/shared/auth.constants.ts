import { i18n } from '@/plugins/i18n'

export interface PermissionDeniedEvent {
  roles?: string[]
  permissions?: string[]
  error?: string
  url?: string
}

export const AUTH_ERROR_REASON = {
  IncorrectCredentials: 'IncorrectCredentials',
  InvalidOrExpiredRefreshToken: 'InvalidOrExpiredRefreshToken',
  InvalidOrExpiredAuthToken: 'InvalidOrExpiredAuthToken',
  PasswordChangeRequired: 'PasswordChangeRequired',
  LoginRequired: 'LoginRequired',
  AccountNotVerified: 'AccountNotVerified'
}

export function convertAuthErrorReason(error: string) {
  const { t } = i18n.global
  switch (error) {
    case AUTH_ERROR_REASON.IncorrectCredentials:
      return t('auth.reason.incorrectCredentials')
    case AUTH_ERROR_REASON.InvalidOrExpiredRefreshToken:
      return t('auth.reason.invalidOrExpiredRefreshToken')
    case AUTH_ERROR_REASON.InvalidOrExpiredAuthToken:
      return t('auth.reason.invalidOrExpiredAuthToken')
    case AUTH_ERROR_REASON.PasswordChangeRequired:
      return t('auth.reason.passwordChangeRequired')
    case AUTH_ERROR_REASON.LoginRequired:
      return t('auth.reason.loginRequired')
    case AUTH_ERROR_REASON.AccountNotVerified:
      return t('auth.reason.accountNotVerified')
    default:
      return t('auth.reason.unknown')
  }
}
