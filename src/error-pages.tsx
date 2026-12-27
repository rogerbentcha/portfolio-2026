import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

export function NotFoundPage() {
  return (
    <main id="main" className="plain-page">
      <title>Page not found · Roger BENTCHA</title>
      <p className="label app-copy">Error 404</p>
      <h1 className="display-xl plain-page__title">Off the map.</h1>
      <p className="body app-copy">
        This page doesn't exist or has moved.{' '}
        <Link className="sp-mention" to="/">
          Back to the portfolio
        </Link>
        .
      </p>
    </main>
  )
}

/** Last-resort boundary: renders outside the layout, so it carries its own page frame. */
export function RouteErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unknown error'

  return (
    <main id="main" className="plain-page">
      <title>Error · Roger BENTCHA</title>
      <p className="label app-copy">Something broke</p>
      <h1 className="display-xl plain-page__title">{message}</h1>
      <p className="body">
        <Link className="sp-mention" to="/">
          Back to home
        </Link>
      </p>
    </main>
  )
}
