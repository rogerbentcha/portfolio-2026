import { contactLinks, identity, links, stackItems } from './shared'
import { getProjects } from './projects'
import type { Portfolio } from './types'

export const en: Portfolio = {
  profile: {
    ...identity,
    role: 'Full-stack software engineer',
    intro:
      'Nearly three years as a work-study developer on B2C and B2B platforms in production. I start from the front end and go all the way to the back end, the cloud and CI/CD.',
    location: 'Paris, France',
    headline: {
      first: 'I’m Roger. I build products end to end.',
      second: [
        { text: 'I work on', dim: true },
        { text: ' front-end' },
        { text: ',', dim: true },
        { text: ' back-end' },
        { text: ' &', dim: true },
        { text: ' cloud' },
        { text: '.', dim: true },
      ],
    },
    about: [
      [
        'Full-stack developer in Paris. For nearly three years I’ve shipped B2C and B2B platforms in production, at ',
        { name: 'Hellio' },
        ' and ',
        { name: 'Preciyus Studio' },
        '.',
      ],
      [
        'On the side I build my own tools: ',
        { name: 'Ferry', href: links.ferry },
        ', a self-hosted deployment platform in Rust.',
      ],
    ],
  },
  stack: [
    { term: 'Front', items: stackItems.front },
    { term: 'Back', items: stackItems.back },
    { term: 'Cloud', items: stackItems.cloud },
    { term: 'AI', items: stackItems.ai },
  ],
  experience: [
    {
      title: 'Hellio',
      period: '10/2024 - 09/2026',
      subtitle: 'Full-stack JavaScript/TypeScript developer, work-study',
    },
    {
      title: 'Preciyus Studio',
      period: '11/2023 - 09/2024',
      subtitle: 'Full-stack JavaScript/TypeScript developer, work-study',
    },
  ],
  projects: getProjects('en'),
  education: [
    {
      title: "Master's in Software Architecture",
      period: '2024 - 2026',
      subtitle: "ESGI Paris · Master's level, RNCP level 7",
    },
    {
      title: "Bachelor's in Software Architecture",
      period: '2023 - 2024',
      subtitle: 'ESGI Nantes',
    },
  ],
  contact: {
    links: contactLinks,
  },
}
