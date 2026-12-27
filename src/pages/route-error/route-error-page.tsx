import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { useI18n } from '@/i18n'

/** Last-resort boundary: renders outside the layout, so it carries its own page frame. */
export function RouteErrorPage() {
  const { routeError } = useI18n().t
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : routeError.unknown

  return (
    <main id="main" className="plain-page">
      <title>{routeError.pageTitle}</title>
      <p className="label app-copy">{routeError.eyebrow}</p>
      <h1 className="display-xl plain-page__title">{message}</h1>
      <p className="body">
        <Link className="sp-mention" to="/">
          {routeError.back}
        </Link>
      </p>
    </main>
  )
}
