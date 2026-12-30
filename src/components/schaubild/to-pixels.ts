// The size of type in the pixels of its slide, from PowerPoint's points.
function toPixels(points: number): number {
	return (points * 96) / 72
}

export { toPixels }
