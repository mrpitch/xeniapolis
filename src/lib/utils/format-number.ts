const numberFormat = new Intl.NumberFormat('de')

// A count with German digit grouping: 88079 → "88.079".
export function formatNumber(value: number): string {
	return numberFormat.format(value)
}
