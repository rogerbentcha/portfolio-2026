import { Outlet, ScrollRestoration } from 'react-router'
import { useI18n } from '@/i18n'

export function RootLayout() {
  const { t } = useI18n()
  return (
    <>
      <a className="skip-link label" href="#main">
        {t.navigation.skip}
      </a>
      <Outlet />
      <ScrollRestoration />
    </>
  )
}
