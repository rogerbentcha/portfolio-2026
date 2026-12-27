import {
  Headline,
  RevealBlock,
  RichText,
  SectionLabel,
  SocialLinks,
  StackList,
} from '@/components/signpost'
import { useI18n } from '@/i18n'
import { REVEAL } from '@/lib/hooks'

const block = (index: number) => REVEAL.start + 2 * REVEAL.line + index * REVEAL.block

/** One viewport, one column: headline, About, Stack and contact icons. */
export function HomePage() {
  const { t, content } = useI18n()
  const { profile } = content

  return (
    <div className="home-page">
      <title>{`${profile.firstName} ${profile.lastName}`}</title>
      <meta name="description" content={`${profile.role}. ${profile.intro}`} />

      <main id="main" className="home-page__main">
        <Headline headline={profile.headline} />

        <RevealBlock as="section" delay={block(0)}>
          <SectionLabel>{t.sections.about}</SectionLabel>
          {profile.about.map((paragraph, index) => (
            <p key={index} className="body app-copy">
              <RichText text={paragraph} />
            </p>
          ))}
        </RevealBlock>
        
        <RevealBlock as="section" delay={block(1)}>
          <SectionLabel>{t.sections.stack}</SectionLabel>
          <StackList rows={content.stack} />
        </RevealBlock>

        <RevealBlock delay={block(2)}>
          <SocialLinks />
        </RevealBlock>
      </main>
    </div>
  )
}
