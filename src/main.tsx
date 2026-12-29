import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Outlet, ScrollRestoration } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { NotFoundPage, RouteErrorPage } from './error-pages'
import { HomePage } from './home-page'
import './tokens.css'
import './styles.css'

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <>
        <a className="skip-link label" href="#main">
          Skip to content
        </a>
        <Outlet />
        <ScrollRestoration />
      </>
    ),
    ErrorBoundary: RouteErrorPage,
    children: [
      { index: true, Component: HomePage },
      {
        path: 'notes/halftone-wave',
        // three.js and the highlighter load only on this page
        lazy: async () => ({ Component: (await import('./halftone-wave/page')).HalftoneWavePage }),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
