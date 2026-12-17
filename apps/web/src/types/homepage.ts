import type { CollectionEntry } from 'astro:content'

export type HomeSection = NonNullable<
  CollectionEntry<'pages'>['data']['homepage']
>['sections'][number]
