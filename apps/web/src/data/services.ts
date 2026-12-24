import type { CollectionEntry } from 'astro:content'

type ServiceDestination = Pick<
  CollectionEntry<'services'>['data'],
  'slug' | 'homepageAnchor'
>

export function getServiceHref(service: ServiceDestination): string {
  return service.homepageAnchor
    ? `/#${service.homepageAnchor}`
    : `/services/${service.slug}`
}
