import { RevealBlock, RevealLine } from './reveal'
import { SocialLinks } from './social-links'

const STACK = {
  Front: ['React', 'TypeScript'],
  Back: ['Node.js', 'NestJS', 'SQL', 'NoSQL'],
  Cloud: ['AWS', 'GCP', 'Docker', 'GitHub Actions'],
  AI: ['Claude Code', 'MCP', 'RAG'],
}

/** One viewport, one column: headline, About, Stack and contact icons. */
export function HomePage() {
  return (
    <div className="home-page">
      <title>Roger BENTCHA</title>
      <meta
        name="description"
        content="Full-stack software engineer. Nearly three years as a work-study developer on B2C and B2B platforms in production. I start from the front end and go all the way to the back end, the cloud and CI/CD."
      />

      <main id="main" className="home-page__main">
        <h1 className="sp-headline headline">
          <RevealLine delay={460}>I’m Roger. I build products end to end.</RevealLine>
          <RevealLine delay={525}>
            <span className="sp-headline__dim">I work on</span> front-end
            <span className="sp-headline__dim">,</span> back-end
            <span className="sp-headline__dim"> &amp;</span> cloud
            <span className="sp-headline__dim">.</span>
          </RevealLine>
        </h1>

        <RevealBlock delay={590}>
          <h2 className="label app-section-label">About</h2>
          <p className="body app-copy">
            Full-stack developer in Paris. For nearly three years I’ve shipped B2C and B2B platforms
            in production, at <span className="app-name">Hellio</span> and{' '}
            <span className="app-name">Preciyus Studio</span>.
          </p>
          <p className="body app-copy">
            On the side I build my own tools:{' '}
            <a className="sp-mention" href="https://ferryd.dev" target="_blank" rel="noopener">
              Ferry
            </a>
            , a self-hosted deployment platform in Rust.
          </p>
        </RevealBlock>

        <RevealBlock delay={670}>
          <h2 className="label app-section-label">Stack</h2>
          <dl className="sp-stack body">
            {Object.entries(STACK).map(([term, items]) => (
              <div key={term} className="sp-stack__row">
                <dt className="sp-stack__term">{term}</dt>
                <dd className="sp-stack__def">
                  {items.map((item) => (
                    <span key={item} className="app-tag">
                      {item}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </RevealBlock>

        <RevealBlock delay={750}>
          <SocialLinks />
        </RevealBlock>
      </main>
    </div>
  )
}
