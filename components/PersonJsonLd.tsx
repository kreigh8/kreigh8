import { fetchQuery } from 'convex/nextjs'
import { api } from '@/convex/_generated/api'
import { SITE_URL } from '@/lib/site'

const PERSON_ID = `${SITE_URL}/#person`
const WEBSITE_ID = `${SITE_URL}/#website`

export default async function PersonJsonLd() {
  const [homeBlurb, socialLinks, homeImage, experiences] = await Promise.all([
    fetchQuery(api.home.getHomeBlurb, {}),
    fetchQuery(api.social.getSocialLinks, {}),
    fetchQuery(api.homeImage.getHomeImage, {}),
    fetchQuery(api.experience.listExperience, {})
  ])

  if (!homeBlurb) {
    return null
  }

  const sameAs = [socialLinks?.linkedIn, socialLinks?.gitHub].filter(Boolean)

  // Unique technology names across all experience entries, so search engines
  // can associate the person with the skills shown on the page.
  const knowsAbout = [
    ...new Set(
      (experiences ?? []).flatMap((experience) =>
        experience.technologies.map((tech) => tech.name)
      )
    )
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: SITE_URL,
        name: 'kreigh8',
        description: homeBlurb.slogan || undefined,
        inLanguage: 'en-US',
        publisher: { '@id': PERSON_ID }
      },
      {
        '@type': 'ProfilePage',
        '@id': `${SITE_URL}/#profilepage`,
        url: SITE_URL,
        name: homeBlurb.title,
        isPartOf: { '@id': WEBSITE_ID },
        mainEntity: { '@id': PERSON_ID }
      },
      {
        '@type': 'Person',
        '@id': PERSON_ID,
        name: homeBlurb.title,
        jobTitle: homeBlurb.subTitle || undefined,
        description: homeBlurb.slogan || undefined,
        url: SITE_URL,
        ...(homeImage?.imageUrl && { image: homeImage.imageUrl }),
        ...(knowsAbout.length > 0 && { knowsAbout }),
        ...(sameAs.length > 0 && { sameAs }),
        ...(socialLinks?.email && { email: socialLinks.email })
      }
    ]
  }

  return (
    <script
      type="application/ld+json"
      // JSON.stringify output is our own admin-authored data, not raw user
      // input, but `<` is escaped anyway so a stray value can't break out
      // of the script tag.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c')
      }}
    />
  )
}
