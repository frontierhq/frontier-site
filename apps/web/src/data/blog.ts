import { getCollection } from 'astro:content'

export async function getBlogPosts() {
  return (await getCollection('blog')).sort((a, b) =>
    b.data.published.localeCompare(a.data.published)
  )
}

export function formatBlogDate(date: string) {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(date))
}
