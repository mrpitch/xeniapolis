'use client'

import { cn } from 'cn'
import * as React from 'react'

import { BlattPlan } from '@/components/schaubild/blatt-plan'
import { BlickpunktMarken } from '@/components/schaubild/blickpunkt-marken'
import type { Look } from '@/components/schaubild/kartei-look'
import { Legende } from '@/components/schaubild/legende'
import { LesegangSwitch } from '@/components/schaubild/lesegang-switch'
import { type LesegangBlickpunkt, Lesekarte } from '@/components/schaubild/lesekarte'
import { LookSwitch } from '@/components/schaubild/look-switch'
import type { Miniatur } from '@/components/schaubild/miniatur-marken'
import { MiniaturMarken } from '@/components/schaubild/miniatur-marken'
import { FRAME_ROOM, placeBlickpunkte } from '@/components/schaubild/place-blickpunkte'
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
import { type Box, boxOnArea, overlaps, usePictureZoom } from '@/lib/picture-zoom'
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
// Blickpunkt frames (issue #368), clear of the card. There a frame carries the number of the
// Blickpunkt, the rest of the drawing steps back, and the next one is marked (issue #369).
// "Frei" takes all of that away until the reader comes back to the Blickpunkt they left (issue #370).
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
	// The signs are those of the Kartei drawing, so the original has no legend and no kind stands out in it.
	const hasLegende = look === 'kartei'
	const hasLesegang = lesegang.length > 0
	const [nummer, setNummer] = useBlickpunkt(lesegang.length)
	// The address keeps the Blickpunkt left for "Frei"; one that names another leads on from there.
	const [freiFrom, setFreiFrom] = React.useState<{ nummer?: number }>()
	if (freiFrom && freiFrom.nummer !== nummer) setFreiFrom(undefined)
	const isFrei = freiFrom !== undefined
	const isLed = hasLesegang && !isFrei
	const isAtBlickpunkt = isLed && nummer !== undefined
	const blickpunkt = isAtBlickpunkt ? lesegang[nummer - 1] : undefined
	const nextBlickpunkt = isAtBlickpunkt ? lesegang.at(nummer) : undefined
	// A sign is picked for the Blickpunkt in view: at the next one, that one's nodes stand out.
	const [pick, setPick] = React.useState<{ kind?: KarteiKind; nummer?: number }>()
	if (pick && pick.nummer !== nummer) setPick(undefined)
	const kind = pick?.kind
	const [visited, setVisited] = React.useState<ReadonlySet<number>>(new Set())
	// However the reader got there: by a button, a key or the address.
	if (nummer !== undefined && !visited.has(nummer)) setVisited(new Set([...visited, nummer]))
	const karteRef = React.useRef<HTMLElement>(null)
	const legendeRef = React.useRef<HTMLDivElement>(null)
	const planRef = React.useRef<HTMLDivElement>(null)

	// What lies on the stage and hides the sheet there.
	function readCovers(isAtTarget: boolean) {
		const stage = areaRef.current
		const karte = boxOnStage(karteRef.current, stage)
		const cards = [...boxOnStage(legendeRef.current, stage), ...karte]
		// With the card below the stage, the plan waits until the reader moves the sheet.
		const hasPlan = !isAtTarget || karte.length > 0
		const plan = hasPlan ? boxOnStage(planRef.current, stage) : []
		const area = { width: stage?.clientWidth ?? 0, height: stage?.clientHeight ?? 0 }
		// With the whole sheet in view there is no plan.
		return (part: Box, isWholeSheet: boolean) =>
			isWholeSheet ? cards : [...cards, ...plan.map((box) => planBox(box, area, part, scene))]
	}

	const pictureZoom = usePictureZoom({
		drawing: { width: scene.width, height: scene.height, largest: largestScale(scene.nodes) },
		target: blickpunkt,
		coverRef: karteRef,
		readCovers,
		targetRoom: FRAME_ROOM,
	})
	const { areaRef, areaProps, show, isFitted, isWhole, isAtTarget, visible } = pictureZoom
	const { steadyScale, visibleScale: scale } = pictureZoom
	// The sheet follows the hand at once, the labels as soon as there is time for them. On
	// Abbildung 5-3 in the dev build, a frame of the zoom takes 17ms so and 67ms without.
	const labelScale = React.useDeferredValue(steadyScale)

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
		if (node) show(boundsOf(node), comfortableScale(node, look))
	})

	// The address can name a label before the stage has a size to show it in.
	const isMeasured = scale !== undefined
	React.useEffect(() => {
		if (isMeasured && selectedKey !== undefined) showSelected()
	}, [isMeasured, selectedKey])

	const places =
		blickpunkt &&
		visible &&
		scale !== undefined &&
		placeBlickpunkte(blickpunkt, nextBlickpunkt, scene, visible, scale, pictureZoom.covers)
	const numbers = places ? [...places.current, ...(places.next ? [places.next] : [])] : []
	// A picked sign or label is what the reader looks for now, on the whole drawing.
	const pickedKind = hasLegende ? kind : undefined
	const shown = pickedKind || selected ? undefined : blickpunkt
	const drawnIds = shown?.drawn && new Set(shown.drawn)

	function isDrawn({ id }: { id: string }) {
		return !drawnIds || drawnIds.has(id)
	}

	function handleKindChange(next: KarteiKind | undefined) {
		setPick({ kind: next, nummer })
	}

	function handleVerweiseToggle() {
		setChoice({ hash, isVerweiseOn: !isVerweiseOn })
	}

	// Picked again, a label is released.
	function handleVerweisSelect(key: string, nodeId?: string) {
		setChoice({ hash, isVerweiseOn: true, ...(key !== selectedKey && { key, nodeId }) })
	}

	// The picture leaves a picked label for the Blickpunkt or for "Frei"; the outlines stay as they are.
	function releaseVerweis() {
		setChoice({ hash: window.location.hash, isVerweiseOn })
	}

	function handleFreiChange(next: boolean) {
		setFreiFrom(next ? { nummer } : undefined)
		setPick(undefined)
		releaseVerweis()
		pictureZoom.showTarget()
	}

	function handleBlickpunktChange(next: number | undefined) {
		setNummer(next)
		releaseVerweis()
		// The current one can be picked again, to come back to it from another part of the sheet.
		pictureZoom.showTarget()
	}

	function handleStep(step: -1 | 1) {
		const next = (nummer ?? 0) + step
		if (next >= 0 && next <= lesegang.length) handleBlickpunktChange(next || undefined)
	}

	function handleNext() {
		handleStep(1)
		// The mark is gone after the last one, and the focus with it.
		areaRef.current?.focus({ preventScroll: true })
	}
	useStepKeys(isLed ? handleStep : undefined)

	function handleKeyDown(event: React.KeyboardEvent) {
		// These step through the Lesegang; with Shift they move the sheet.
		if (isLed && stepOf(event) !== undefined) return
		pictureZoom.handleKeyDown(event)
	}

	return (
		<>
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 py-3 md:px-6">
				{children}
				<div
					data-pagefind-ignore=""
					className="flex max-w-full flex-wrap items-center gap-x-6 gap-y-3 text-sm noscript:hidden"
				>
					{/* One line that scrolls sideways in a narrow window: a second one would come out of the
					    height of the stage. The padding leaves room for the focus rings. */}
					<div className="-mx-5 -my-1 flex min-w-0 items-center gap-x-2 overflow-x-auto px-5 py-1 md:contents">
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
						{hasLesegang && <LesegangSwitch isFrei={isFrei} onFreiChange={handleFreiChange} />}
						<LookSwitch look={look} onLookChange={handleLookChange} />
					</div>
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
							aria-label={t(isLed ? 'schaubild.buehne.lesegang' : 'schaubild.buehne')}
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
								emphasis={pickedKind ?? shown?.emphasised}
								drawn={shown?.drawn}
								isCloseUp={shown !== undefined && pictureZoom.isCloseUp}
								{...(visible && {
									viewBox: `${visible.x} ${visible.y} ${visible.width} ${visible.height}`,
								})}
								data-pagefind-ignore=""
								className="absolute inset-0"
							/>
							{isVerweiseOn && visible && scale !== undefined && (
								<VerweisMarken
									nodes={scene.nodes.filter(isDrawn)}
									verweise={verweise}
									selected={selectedKey}
									onSelect={handleVerweisSelect}
									visible={visible}
									scale={scale}
								/>
							)}
							{isAtBlickpunkt && places && (
								<BlickpunktMarken
									nummer={nummer}
									places={places}
									nextTitle={nextBlickpunkt?.title}
									onNext={handleNext}
								/>
							)}
							{visible && scale !== undefined && (
								<MiniaturMarken
									miniaturen={miniaturen.filter(isDrawn)}
									visible={visible}
									scale={scale}
									keepClear={[
										...selectedBoxes.map((box) => boxOnArea(box, visible, scale)),
										...numbers,
									]}
								/>
							)}
							{visible && (
								<BlattPlan
									still={still}
									imageBase={imageBase}
									look={look}
									visible={visible}
									framed={blickpunkt?.framed}
									cardRef={planRef}
									// Drawn before the first zoom, which would wait for it otherwise. Invisible, not
									// hidden: its words are measured to fit their forms.
									className={cn(
										isWhole && 'invisible',
										// On a narrow stage it would hide what the Blickpunkt has just brought into view.
										!isWhole && isAtTarget && 'invisible lg:visible',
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
								isLed && 'lg:bottom-2/3',
							)}
						/>
					</div>
					{hasLesegang && (
						// Below the stage in a narrow window. In a wide one it lies over its bottom left corner
						// and ends before the middle, as the legend does: the right half belongs to the plan.
						<div
							// Still mounted, so that it is as the reader left it when they come back from "Frei".
							hidden={isFrei}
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
