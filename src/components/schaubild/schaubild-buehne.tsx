'use client'

import { cn } from 'cn'
import * as React from 'react'

import { BlattPlan } from '@/components/schaubild/blatt-plan'
import type { Look } from '@/components/schaubild/kartei-look'
import { Legende } from '@/components/schaubild/legende'
import { type LesegangBlickpunkt, Lesekarte } from '@/components/schaubild/lesekarte'
import { LookSwitch } from '@/components/schaubild/look-switch'
import type { Miniatur } from '@/components/schaubild/miniatur-marken'
import { MiniaturMarken } from '@/components/schaubild/miniatur-marken'
import { planBox } from '@/components/schaubild/plan-corner'
import { comfortableScale, largestScale } from '@/components/schaubild/type-size'
import { useBlickpunkt } from '@/components/schaubild/use-blickpunkt'
import { stepOf, useStepKeys } from '@/components/schaubild/use-step-keys'
import { VerweisKarte } from '@/components/schaubild/verweis-karte'
import { type Verwandtes, VerweisListe } from '@/components/schaubild/verweis-liste'
import { VerweisMarken } from '@/components/schaubild/verweis-marken'
import { Zeichnung } from '@/components/schaubild/zeichnung'
import { Button } from '@/components/ui/button'
import { ZoomLeiste } from '@/components/ui/zoom-leiste'
import type { Scene, SceneNode } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { useLocationHash } from '@/lib/hooks/use-location-hash'
import { type Box, overlaps, usePictureZoom } from '@/lib/picture-zoom'
import type { KarteiKind } from '@/lib/schaubild'
import { verweisAnchor } from '@/lib/utils/verweis-anchor'

interface SchaubildBuehneProps {
	scene: Scene
	// The same without what the plan can't show. Made once by the page, like `kinds`.
	still: Scene
	imageBase: string
	// What the drawing shows, for a reader who can't see it.
	label: string
	// The head of the page, which shares its row with the zoom buttons: laid over the stage,
	// they would hide a corner of the sheet for good.
	children: React.ReactNode
	// The kinds of nodes in the scene, for the legend. Found once by the page, not on every step
	// of a drag.
	kinds: readonly KarteiKind[]
	// The embedded slides on the sheet that are Schaubilder of their own.
	miniaturen?: readonly Miniatur[]
	// The other Schaubilder that share a label with this one.
	verwandte?: readonly Verwandtes[]
	// Its Blickpunkte in their order. Made once by the page: the view stays on the framed part
	// for as long as the Blickpunkt is the same object.
	lesegang?: readonly LesegangBlickpunkt[]
	// What stands next to the stage.
	beside?: React.ReactNode
}

// The box around a node as it stands on the sheet, turned or not.
function boundsOf({ x, y, width, height, rotation }: SceneNode): Box {
	const angle = (rotation * Math.PI) / 180
	const [cos, sin] = [Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))]
	const across = width * cos + height * sin
	const down = width * sin + height * cos
	return {
		x: x + (width - across) / 2,
		y: y + (height - down) / 2,
		width: across,
		height: down,
	}
}

// The box of a card that lies on the stage, seen from the stage's top left corner; nothing for
// one that is not there or stands below the stage.
function boxOnStage(card: HTMLElement | null, stage: HTMLElement | null): Box[] {
	if (!card || !stage) return []
	const { left, top, width, height } = card.getBoundingClientRect()
	if (width === 0) return []
	const origin = stage.getBoundingClientRect()
	const box = { x: left - origin.left, y: top - origin.top, width, height }
	return overlaps(box, { x: 0, y: 0, width: origin.width, height: origin.height }) ? [box] : []
}

// The stage of a Schaubild (issue #360): the reader zooms with the wheel, a pinch, the buttons
// or `+` and `-`, and moves the sheet by dragging or with the arrow keys. Until the script
// has measured the stage, and without JavaScript, the whole sheet stands there with every label.
// A switch changes between the Kartei drawing and the original one (issue #361). A tag on each
// miniature leads to its own page (issue #366). The legend brings one kind of shape forward
// (issue #362). While the reader is zoomed in, a plan shows which part is in view (issue #363).
// Another switch outlines the labels that stand on other Schaubilder too and lists them beside the
// stage; an address that names such a label starts there (issue #367).
// The Lesekarte leads through the Lesegang, if there is one, and moves the view to what each
// Blickpunkt frames (issue #368).
function SchaubildBuehne({
	scene,
	still,
	imageBase,
	label,
	children,
	kinds,
	miniaturen = [],
	verwandte = [],
	lesegang = [],
	beside,
}: SchaubildBuehneProps) {
	// The Kartei drawing first (ADR-0009).
	const [look, handleLookChange] = React.useState<Look>('kartei')
	const [kind, handleKindChange] = React.useState<KarteiKind>()
	// The signs are those of the Kartei drawing, so the original has no legend and shows all.
	const hasLegende = look === 'kartei'
	const hasLesegang = lesegang.length > 0
	const [nummer, setNummer] = useBlickpunkt(lesegang.length)
	const [visited, setVisited] = React.useState<ReadonlySet<number>>(new Set())
	// However the reader got there: by a button, a key or the address.
	if (nummer !== undefined && !visited.has(nummer)) setVisited(new Set([...visited, nummer]))
	const karteRef = React.useRef<HTMLElement>(null)
	const pictureZoom = usePictureZoom({
		drawing: { width: scene.width, height: scene.height, largest: largestScale(scene.nodes) },
		target: nummer === undefined ? undefined : lesegang[nummer - 1],
		coverRef: karteRef,
	})
	const { areaRef, areaProps, show, scale, isFitted, isAtTarget, visible } = pictureZoom
	const legendeRef = React.useRef<HTMLDivElement>(null)
	const planRef = React.useRef<HTMLDivElement>(null)
	// The sheet follows the hand at once, the labels as soon as there is time for them. On
	// Abbildung 5-3 in the dev build, a frame of the zoom takes 17ms so and 67ms without.
	const labelScale = React.useDeferredValue(scale)

	const verweise = [
		...new Map(
			verwandte.flatMap((item) => item.verweise).map((verweis) => [verweis.key, verweis]),
		).values(),
	]
	const hash = useLocationHash()
	const arrivedAt = verweise.find(({ key }) => hash === `#${verweisAnchor(key)}`)
	// What the reader chose here; until then, and once the address changes, the address decides.
	const [choice, setChoice] = React.useState<{
		hash: string
		isVerweiseOn: boolean
		key?: string
		// The node picked on the stage: a label can stand on the sheet twice.
		nodeId?: string
	}>()
	const current = choice?.hash === hash ? choice : undefined
	const { isVerweiseOn, key: selectedKey } = current ?? {
		isVerweiseOn: arrivedAt !== undefined,
		key: arrivedAt?.key,
	}
	const selected = verweise.find(({ key }) => key === selectedKey)
	const selectedBoxes = selected
		? scene.nodes.filter(({ id }) => selected.nodeIds.includes(id)).map(boundsOf)
		: []

	const showSelected = React.useEffectEvent(() => {
		const nodeId = current?.nodeId ?? selected?.nodeIds[0]
		const node = scene.nodes.find(({ id }) => id === nodeId)
		if (!node) return
		const stage = areaRef.current
		const cards = [legendeRef, karteRef].flatMap((ref) => boxOnStage(ref.current, stage))
		const plan = boxOnStage(planRef.current, stage)

		function coversOf(part: Box, isWholeSheet: boolean) {
			// With the whole sheet in view there is no plan.
			if (isWholeSheet || !stage) return cards
			const area = { width: stage.clientWidth, height: stage.clientHeight }
			return [...cards, ...plan.map((box) => planBox(box, area, part, scene))]
		}

		show(boundsOf(node), comfortableScale(node, look), coversOf)
	})

	// The address can name a label before the stage has a size to show it in.
	const isMeasured = scale !== undefined
	React.useEffect(() => {
		if (isMeasured && selectedKey !== undefined) showSelected()
	}, [isMeasured, selectedKey])

	function handleVerweiseToggle() {
		setChoice({ hash, isVerweiseOn: !isVerweiseOn })
	}

	// Picked again, a label is released.
	function handleVerweisSelect(key: string, nodeId?: string) {
		setChoice({ hash, isVerweiseOn: true, ...(key !== selectedKey && { key, nodeId }) })
	}

	function handleBlickpunktChange(next: number | undefined) {
		setNummer(next)
		// The view leaves a picked label for the Blickpunkt; the outlines stay as they are.
		setChoice({ hash: window.location.hash, isVerweiseOn })
		// The current one can be picked again, to come back to it from another part of the sheet.
		pictureZoom.showTarget()
	}

	function handleStep(step: -1 | 1) {
		const next = (nummer ?? 0) + step
		if (next >= 0 && next <= lesegang.length) handleBlickpunktChange(next || undefined)
	}
	useStepKeys(hasLesegang ? handleStep : undefined)

	function handleKeyDown(event: React.KeyboardEvent) {
		// These step through the Lesegang; with Shift they move the sheet.
		if (hasLesegang && stepOf(event) !== undefined) return
		pictureZoom.handleKeyDown(event)
	}

	return (
		<>
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 py-3 md:px-6">
				{children}
				<div
					data-pagefind-ignore=""
					className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm noscript:hidden"
				>
					{verweise.length > 0 && (
						<Button
							variant={isVerweiseOn ? 'secondary' : 'outline'}
							size="lg"
							aria-pressed={isVerweiseOn}
							onClick={handleVerweiseToggle}
							className="h-11 aria-pressed:border-foreground lg:h-9"
						>
							{t('schaubild.verweise', { n: verweise.length })}
						</Button>
					)}
					<LookSwitch look={look} onLookChange={handleLookChange} />
					<ZoomLeiste pictureZoom={pictureZoom} hasFit onKeyDown={handleKeyDown} />
				</div>
			</div>
			<div className="flex min-h-0 flex-1 flex-col lg:flex-row">
				<div className="relative isolate flex min-w-0 flex-1 flex-col">
					<div className="relative flex min-h-48 flex-1">
						<div
							ref={areaRef}
							data-slot="buehne"
							role="group"
							aria-label={t(hasLesegang ? 'schaubild.buehne.lesegang' : 'schaubild.buehne')}
							className={cn(
								'relative min-w-0 flex-1 touch-none overflow-hidden outline-none select-none',
								// The focus ring lies over the sheet, which would cover one of the stage itself.
								'after:pointer-events-none after:absolute after:inset-0 after:ring-ring after:ring-inset focus-visible:after:ring-3',
								!isFitted && 'cursor-grab active:cursor-grabbing',
							)}
							{...areaProps}
							// Before the stage is measured, the keys would do nothing.
							{...(scale !== undefined && { tabIndex: 0, onKeyDown: handleKeyDown })}
						>
							<Zeichnung
								scene={scene}
								imageBase={imageBase}
								label={label}
								look={look}
								scale={labelScale}
								emphasis={hasLegende ? kind : undefined}
								{...(visible && {
									viewBox: `${visible.x} ${visible.y} ${visible.width} ${visible.height}`,
								})}
								data-pagefind-ignore=""
								className="absolute inset-0"
							/>
							{isVerweiseOn && visible && scale !== undefined && (
								<VerweisMarken
									nodes={scene.nodes}
									verweise={verweise}
									selected={selectedKey}
									onSelect={handleVerweisSelect}
									visible={visible}
									scale={scale}
								/>
							)}
							{visible && scale !== undefined && (
								<MiniaturMarken
									miniaturen={miniaturen}
									visible={visible}
									scale={scale}
									keepClear={selectedBoxes}
								/>
							)}
							{visible && (
								<BlattPlan
									still={still}
									imageBase={imageBase}
									look={look}
									visible={visible}
									cardRef={planRef}
									// Drawn before the first zoom, which would wait for it otherwise. Invisible, not
									// hidden: its words are measured to fit their forms.
									className={cn(
										isFitted && 'invisible',
										// On a narrow stage it would hide what the Blickpunkt has just brought into view.
										!isFitted && isAtTarget && 'invisible lg:visible',
									)}
								/>
							)}
						</div>
						{/* Beside the zoom area, not in it: there the wheel, a drag and the arrow keys move the sheet. */}
						<Legende
							kinds={kinds}
							kind={kind}
							onKindChange={handleKindChange}
							cardRef={legendeRef}
							// Still mounted, so that it is as open as before when the Kartei drawing is back.
							className={cn(
								!hasLegende && 'hidden',
								// Open, it ends above the highest Lesekarte.
								hasLesegang && 'lg:bottom-2/3',
							)}
						/>
					</div>
					{hasLesegang && (
						// Below the stage in a narrow window. In a wide one it lies over its bottom left corner
						// and ends before the middle, as the legend does: the right half belongs to the plan.
						<div
							className={cn(
								'flex max-h-1/2 min-h-0 border-t lg:pointer-events-none lg:absolute lg:inset-y-2 lg:right-1/2 lg:left-2 lg:max-h-none lg:items-end lg:border-t-0 lg:pr-2',
								// A narrow window has no room for both cards and the stage.
								isVerweiseOn && 'hidden lg:flex',
							)}
						>
							<Lesekarte
								ref={karteRef}
								lesegang={lesegang}
								current={nummer}
								visited={visited}
								onBlickpunktChange={handleBlickpunktChange}
								onStep={handleStep}
								className="w-full lg:pointer-events-auto lg:max-h-3/5 lg:max-w-152 lg:rounded-lg lg:border"
							/>
						</div>
					)}
				</div>
				{isVerweiseOn && (
					<VerweisKarte>
						<VerweisListe
							verwandte={verwandte}
							selected={selected}
							onSelect={handleVerweisSelect}
						/>
					</VerweisKarte>
				)}
				{beside}
			</div>
		</>
	)
}

export { SchaubildBuehne }
