import { contactLinks, identity, links, stackItems } from './shared'
import { getProjects } from './projects'
import type { Portfolio } from './types'

export const fr: Portfolio = {
  profile: {
    ...identity,
    role: 'Software engineer full-stack',
    intro:
      "Près de trois ans d'alternance sur des plateformes B2C et B2B en production. Je pars du front-end et je vais jusqu'au back-end, au cloud et à la CI/CD.",
    location: 'Paris, Île-de-France',
    headline: {
      first: 'Moi, c’est Roger. Je construis des produits.',
      second: [
        { text: 'Du', dim: true },
        { text: ' front-end' },
        { text: ' au', dim: true },
        { text: ' back-end' },
        { text: ', jusqu’au', dim: true },
        { text: ' cloud' },
        { text: '.', dim: true },
      ],
    },
    about: [
      [
        'Développeur full-stack à Paris. Depuis près de trois ans, je livre des plateformes B2C et B2B en production, chez ',
        { name: 'Hellio' },
        ' puis ',
        { name: 'Preciyus Studio' },
        '.',
      ],
      [
        'À côté, je construis mes propres outils : ',
        { name: 'Ferry', href: links.ferry },
        ', une plateforme de déploiement auto-hébergée en Rust.',
      ],
    ],
  },
  stack: [
    { term: 'Front', items: stackItems.front },
    { term: 'Back', items: stackItems.back },
    { term: 'Cloud', items: stackItems.cloud },
    { term: 'IA', items: stackItems.ai },
  ],
  experience: [
    {
      title: 'Hellio',
      period: '10/2024 - 09/2026',
      subtitle: 'Développeur full-stack JavaScript/TypeScript, alternance',
    },
    {
      title: 'Preciyus Studio',
      period: '11/2023 - 09/2024',
      subtitle: 'Développeur full-stack JavaScript/TypeScript, alternance',
    },
  ],
  projects: getProjects('fr'),
  education: [
    {
      title: 'Master Architecture des Logiciels',
      period: '2024 - 2026',
      subtitle: 'ESGI Paris · Bac+5, titre RNCP niveau 7',
    },
    {
      title: 'Bachelor Architecture Logicielle',
      period: '2023 - 2024',
      subtitle: 'ESGI Nantes',
    },
  ],
  contact: {
    links: contactLinks,
  },
}
