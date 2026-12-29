const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})
const businessDateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
})

export function formatDate(date: string) {
  return dateFormat.format(new Date(date + 'T00:00:00Z'))
}

export function formatBusinessDate(date: string) {
  return businessDateFormat.format(new Date(date + 'T00:00:00Z'))
}
