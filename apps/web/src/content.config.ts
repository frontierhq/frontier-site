import { defineCollection, reference } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const relatedEntry = z.object({
  title: z.string(),
  slug: z.string(),
  summary: z.string().optional(),
})

const sectionIntroduction = z.object({
  eyebrow: z.string(),
  heading: z.string(),
  body: z.string(),
})

const contentCard = z.object({ title: z.string(), body: z.string() })
const serviceSummary = contentCard.extend({
  href: z.string().optional(),
  linkLabel: z.string().optional(),
})
const homepageSection = z.discriminatedUnion('type', [
  sectionIntroduction.extend({
    type: z.literal('what-we-do'),
    items: z
      .array(
        serviceSummary.extend({
          inlineService: reference('services').optional(),
        })
      )
      .min(1),
  }),
  sectionIntroduction.extend({
    type: z.literal('how-we-work'),
    steps: z.array(contentCard).min(1),
  }),
  sectionIntroduction.extend({
    type: z.literal('case-studies'),
    slugs: z.array(z.string()).min(1),
  }),
  sectionIntroduction.extend({
    type: z.literal('partners'),
    slugs: z.array(z.string()).min(1).optional(),
  }),
  z.object({
    type: z.literal('articles-and-events'),
    heading: z.string(),
  }),
  sectionIntroduction.extend({
    type: z.literal('cta'),
    primaryCtaLabel: z.string(),
    primaryCtaUrl: z.string(),
  }),
])

const services = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    featured: z.boolean().optional(),
    summary: z.string().optional(),
    overview: z.string().optional(),
    positioning: z.string().optional(),
    sortOrder: z.number().optional(),
    homepageAnchor: z
      .string()
      .regex(/^[a-z][a-z0-9-]*$/)
      .optional(),
    capabilities: z.array(z.string()).default([]),
    outcomes: z.array(z.string()).default([]),
    technologies: z.array(z.string()).default([]),
    relatedCaseStudies: z.array(relatedEntry).default([]),
  }),
})

const partners = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/partners' }),
  schema: z.object({
    name: z.string(),
    slug: z.string(),
    featured: z.boolean().optional(),
    partnerType: z.enum(['vendor', 'var']).optional(),
    category: z.string().optional(),
    summary: z.string().optional(),
    overview: z.string().optional(),
    logo: z.string().optional(),
    website: z.string().optional(),
    products: z.array(z.string()).default([]),
    capabilities: z.array(z.string()).default([]),
    relatedServices: z.array(relatedEntry).default([]),
  }),
})

const caseStudies = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/case-studies' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    featured: z.boolean().optional(),
    summary: z.string(),
    clientType: z.string().optional(),
    environment: z.array(z.string()).default([]),
    problem: z.string(),
    solution: z.string(),
    outcome: z.string(),
    metrics: z
      .array(
        z.object({
          label: z.string(),
          value: z.string(),
          featured: z.boolean().optional(),
        })
      )
      .default([]),
    services: z.array(relatedEntry).default([]),
  }),
})

const pages = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    hero: z.record(z.string(), z.string()).optional(),
    sections: z.array(z.unknown()).optional(),
    homepage: z
      .object({
        sections: z
          .array(homepageSection)
          .min(5)
          .refine(
            (sections) =>
              new Set(sections.map((section) => section.type)).size ===
                sections.length &&
              sections.filter(
                (section) => section.type !== 'articles-and-events'
              ).length === 5,
            'Include each core homepage section exactly once.'
          ),
      })
      .optional(),
    contact: z
      .object({
        formHeading: z.string(),
        formDescription: z.string(),
        email: z.email(),
        emailHeading: z.string(),
        phone: z.string(),
        phoneHeading: z.string(),
        addressHeading: z.string(),
        address: z.array(z.string()).min(1),
        expectationsHeading: z.string(),
        expectations: z.array(contentCard).min(1),
      })
      .optional(),
  }),
})

const legal = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
  }),
})

const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    author: z.string(),
    published: z.iso.date(),
    category: z.enum(['technical', 'news']),
    related: z.object({ title: z.string(), href: z.string() }).optional(),
  }),
})

const events = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/events' }),
  schema: z
    .object({
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
      date: z.iso.date(),
      endDate: z.iso.date().optional(),
      location: z.string().trim().min(1),
      registrationUrl: z.url({ protocol: /^https?$/ }).optional(),
    })
    .refine(({ date, endDate }) => !endDate || endDate >= date, {
      path: ['endDate'],
      message: 'The end date must be on or after the start date.',
    }),
})

export const collections = {
  services,
  partners,
  caseStudies,
  pages,
  legal,
  blog,
  events,
}
