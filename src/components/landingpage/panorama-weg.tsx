// What joins the two drawings of the Landingpage (Figma "Xenia / Landing /
// Panorama" 37181:56075, issue #328). Below `md` a dashed path between the stacked
// Stränge. From `md` the ground line that closes the gap between the two
// drawings' own, with a dashed path above it. Both svgs use the drawings' height
// (240 units) and stretch in width only; `non-scaling-stroke` keeps the lines, the
// 4/6px dashes and the dots, zero-length lines with round caps, in shape.
function PanoramaWeg() {
	return (
		<>
			<svg
				data-slot="panorama-weg-stacked"
				aria-hidden="true"
				viewBox="0 0 2 64"
				className="mx-auto h-16 w-0.5 overflow-visible md:hidden"
			>
				<path
					fill="none"
					d="M1 0V64"
					strokeWidth="2"
					strokeLinecap="round"
					strokeDasharray="4 6"
					className="stroke-primary"
				/>
			</svg>
			{/* From the end of one drawing's ground line to the start of the other's: a column's
			    middle is 25% - 8px (a quarter of the 32px gap), and the line ends 92, 115 and 138px from it. */}
			<div
				data-slot="panorama-weg"
				aria-hidden="true"
				// eslint-disable-next-line restrictions/arbitrary-size-classes
				className="absolute inset-x-[calc(25%+84px)] top-0 hidden h-60 md:block lg:inset-x-[calc(25%+107px)] lg:h-75 xl:inset-x-[calc(25%+130px)] xl:h-90"
			>
				<svg
					viewBox="0 0 100 240"
					preserveAspectRatio="none"
					className="absolute size-full overflow-visible"
				>
					<path
						fill="none"
						d="M0 196H100"
						vectorEffect="non-scaling-stroke"
						className="stroke-foreground stroke-2 lg:stroke-[2.5px] xl:stroke-3"
					/>
				</svg>
				<div className="absolute inset-x-2 inset-y-0">
					<svg
						viewBox="0 0 348 240"
						preserveAspectRatio="none"
						className="size-full overflow-visible"
					>
						<path
							fill="none"
							d="M0 178C109.3 88 238.7 228 348 178"
							strokeWidth="2"
							strokeLinecap="round"
							strokeDasharray="4 6"
							vectorEffect="non-scaling-stroke"
							className="stroke-primary"
						/>
						<path
							fill="none"
							d="M0 178h0M348 178h0"
							strokeWidth="10"
							strokeLinecap="round"
							vectorEffect="non-scaling-stroke"
							className="stroke-primary"
						/>
					</svg>
				</div>
			</div>
		</>
	)
}

export { PanoramaWeg }
