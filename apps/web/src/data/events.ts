import { getCollection, type CollectionEntry } from 'astro:content'

type EventDates = Pick<CollectionEntry<'events'>['data'], 'date' | 'endDate'>

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
})

export function formatEventDate(date: string) {
  return dateFormat.format(new Date(date))
}

export function isUpcomingEvent({ date, endDate }: EventDates, today: string) {
  return (endDate ?? date) >= today
}

export async function getEventSchedule() {
  const today = new Date().toISOString().slice(0, 10)
  const events = (await getCollection('events')).sort(
    (a, b) => a.data.date.localeCompare(b.data.date) || a.id.localeCompare(b.id)
  )
  const upcoming = events.filter(({ data }) => isUpcomingEvent(data, today))
  const past = events
    .filter(({ data }) => !isUpcomingEvent(data, today))
    .reverse()
  return { upcoming, past }
}
