import type { Person } from './types'

// The credits order: by name, German collation.
export function sortPersonen(personen: readonly Person[]): Person[] {
	return [...personen].sort((a, b) => a.title.localeCompare(b.title, 'de'))
}
