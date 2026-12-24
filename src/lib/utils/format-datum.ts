const day = { day: 'numeric' } as const
const month = { month: 'long' } as const
const year = { year: 'numeric' } as const

const formats = [
	new Intl.DateTimeFormat('de', { ...year, timeZone: 'UTC' }),
	new Intl.DateTimeFormat('de', { ...month, ...year, timeZone: 'UTC' }),
	new Intl.DateTimeFormat('de', { ...day, ...month, ...year, timeZone: 'UTC' }),
]

// A date in German, as precise as it is stated: "2015-09-05" → "5. September 2015",
// "2022-08" → "August 2022", "1993" → "1993".
export function formatDatum(datum: string): string {
	return formats[datum.split('-').length - 1].format(new Date(datum))
}
