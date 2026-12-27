import { Link } from 'react-router'
import { useI18n } from '@/i18n'

export function NotFoundPage() {
  const { notFound } = useI18n().t
  return (
    <main id="main" className="plain-page">
      <title>{notFound.pageTitle}</title>
      <p className="label app-copy">{notFound.eyebrow}</p>
      <h1 className="display-xl plain-page__title">{notFound.title}</h1>
      <p className="body app-copy">
        {notFound.body}{' '}
        <Link className="sp-mention" to="/">
          {notFound.back}
        </Link>
        .
      </p>
    </main>
  )
}
