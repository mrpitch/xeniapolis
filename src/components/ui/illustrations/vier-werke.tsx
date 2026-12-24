import type * as React from 'react'

import { IllustrationFrame } from './illustration-frame'

function VierWerke({ label, ...props }: { label: string } & React.ComponentProps<'svg'>) {
	return (
		<svg
			data-slot="illustration-vier-werke"
			role="img"
			aria-label={label}
			viewBox="0 0 240 240"
			{...props}
		>
			<g>
				<IllustrationFrame />
				<rect
					x="60"
					y="92"
					width="28"
					height="104"
					strokeWidth="2"
					strokeLinejoin="round"
					className="fill-card stroke-foreground"
				/>
				<line
					fill="none"
					x1="61"
					y1="107"
					x2="87"
					y2="107"
					strokeWidth="2"
					strokeLinecap="round"
					className="stroke-foreground"
				/>
				<line
					fill="none"
					x1="61"
					y1="179"
					x2="87"
					y2="179"
					strokeWidth="2"
					strokeLinecap="round"
					className="stroke-foreground"
				/>
				<rect
					x="88"
					y="60"
					width="36"
					height="136"
					strokeWidth="2"
					strokeLinejoin="round"
					className="fill-primary stroke-foreground"
				/>
				<rect x="96" y="80" width="20" height="28" className="fill-primary-foreground" />
				<line
					fill="none"
					x1="89"
					y1="171"
					x2="123"
					y2="171"
					strokeWidth="2"
					strokeLinecap="round"
					className="stroke-foreground"
				/>
				<rect
					x="124"
					y="80"
					width="28"
					height="116"
					strokeWidth="2"
					strokeLinejoin="round"
					className="fill-chart-4 stroke-foreground"
				/>
				<line
					fill="none"
					x1="125"
					y1="95"
					x2="151"
					y2="95"
					strokeWidth="2"
					strokeLinecap="round"
					className="stroke-foreground"
				/>
				<line
					fill="none"
					x1="125"
					y1="179"
					x2="151"
					y2="179"
					strokeWidth="2"
					strokeLinecap="round"
					className="stroke-foreground"
				/>
				<rect
					x="151.976"
					y="101.03"
					width="24"
					height="96"
					transform="rotate(-8.4 151.976 101.03)"
					strokeWidth="2"
					strokeLinejoin="round"
					className="fill-card stroke-foreground"
				/>
				<line
					fill="none"
					x1="154.752"
					y1="119.826"
					x2="178.494"
					y2="116.32"
					strokeWidth="2"
					className="stroke-foreground"
				/>
			</g>
		</svg>
	)
}

export { VierWerke }
