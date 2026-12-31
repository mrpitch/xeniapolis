'use client'

import { cn } from 'cn'
import * as React from 'react'

import { BeschriftungMarken } from '@/components/schaubild/beschriftung-marken'
import { BlattPlan } from '@/components/schaubild/blatt-plan'
import { BlickpunktMarken } from '@/components/schaubild/blickpunkt-marken'
import type { Look } from '@/components/schaubild/kartei-look'
import { Legende } from '@/components/schaubild/legende'
import { LesegangSwitch } from '@/components/schaubild/lesegang-switch'
import { Lesekarte, type LesekarteLesegang } from '@/components/schaubild/lesekarte'
import { LookSwitch } from '@/components/schaubild/look-switch'
import type { Miniatur } from '@/components/schaubild/miniatur-marken'
import { MiniaturMarken } from '@/components/schaubild/miniatur-marken'
import { FRAME_ROOM, placeBlickpunkte } from '@/components/schaubild/place-blickpunkte'
import { planBox } from '@/components/schaubild/plan-corner'
import { comfortableScale, largestScale } from '@/components/schaubild/type-size'
import { useLesegangAddress } from '@/components/schaubild/use-lesegang-address'
import { stepOf, useStepKeys } from '@/components/schaubild/use-step-keys'
import { VerweisKarte } from '@/components/schaubild/verweis-karte'
import { type Verwandtes, VerweisListe } from '@/components/schaubild/verweis-liste'
import { VerweisMarken } from '@/components/schaubild/verweis-marken'
import { Zeichnung } from '@/components/schaubild/zeichnung'
import { Button } from '@/components/ui/button'
import { ZoomLeiste } from '@/components/ui/zoom-leiste'
import type { Scene, SceneNode } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { useIsWide } from '@/lib/hooks/use-is-wide'
import { useKeptFocus } from '@/lib/hooks/use-kept-focus'
import { useLocationHash } from '@/lib/hooks/use-location-hash'
import { type Box, boxOnArea, overlaps, usePictureZoom } from '@/lib/picture-zoom'
import type { GenannteBeschriftung, KarteiKind } from '@/lib/schaubild'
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
	// Its Lesegang, if it has one. Made once by the page: the view stays on the framed part
	// for as long as the Blickpunkt is the same object.
	lesegang?: LesekarteLesegang
	// The labels of the picture its text names.
	beschriftungen?: readonly GenannteBeschriftung[]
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
// The words of the card and the labels in the picture light each other, and a chosen label comes
// into view (issue #371).
// "Frei" takes the Lesegang away until the reader comes back to the Blickpunkt they left (issue #370)
// or chooses a label it names.
// In a window below `lg` the card is a sheet along the bottom edge with the stage above it, and the
// legend and the plan, which is always there then, stand in the rows of controls, so that nothing lies on the picture (issue #374).
function SchaubildBuehne({
	scene,
	still,
	imageBase,
	label,
	children,
	kinds,
	miniaturen = [],
	verwandte = [],
	lesegang,
	beschriftungen = [],
	beside,
}: SchaubildBuehneProps) {
	// The Kartei drawing first (ADR-0009).
	const [look, handleLookChange] = React.useState<Look>('kartei')
	// The signs are those of the Kartei drawing, so the original has no legend and no kind stands out in it.
	const hasLegende = look === 'kartei'
	const [isLegendeOpen, setIsLegendeOpen] = React.useState(false)
	const isWide = useIsWide()
	const blickpunkte = lesegang?.blickpunkte ?? []
	const hasLesegang = lesegang !== undefined
	const [{ nummer, key: chosenKey }, setPlace] = useLesegangAddress(
		blickpunkte.length,
		beschriftungen.map(({ key }) => key),
	)
	const chosen = beschriftungen.find(({ key }) => key === chosenKey)
	// The one picked on the stage: a label can stand on the sheet twice.
	const [chosenNodeId, setChosenNodeId] = React.useState<string>()
	// The address keeps the Blickpunkt left for "Frei"; one that names another leads on from there,
	// and so does a chosen label: the Lesekarte says where the text names it.
	const [freiFrom, setFreiFrom] = React.useState<{ nummer?: number }>()
	if (freiFrom && (freiFrom.nummer !== nummer || chosen)) setFreiFrom(undefined)
	const isFrei = freiFrom !== undefined
	const isLed = hasLesegang && !isFrei
	const isAtBlickpunkt = isLed && nummer !== undefined
	const blickpunkt = isAtBlickpunkt ? blickpunkte[nummer - 1] : undefined
	const nextBlickpunkt = isAtBlickpunkt ? blickpunkte.at(nummer) : undefined
	// A sign is picked for the Blickpunkt in view: at the next one, that one's nodes stand out.
	const [pick, setPick] = React.useState<{ kind?: KarteiKind; nummer?: number }>()
	if (pick && pick.nummer !== nummer) setPick(undefined)
	const kind = pick?.kind
	const [visited, setVisited] = React.useState<ReadonlySet<number>>(new Set())
	// However the reader got there: by a button, a key or the address.
	if (nummer !== undefined && !visited.has(nummer)) setVisited(new Set([...visited, nummer]))
	// What the pointer or the focus is on, in the card or in the picture. At another Blickpunkt it
	// is gone, for the word may have left with its text.
	const [pointed, setPointed] = React.useState<{
		keys: readonly string[]
		nummer?: number
	}>()
	if (pointed && pointed.nummer !== nummer) setPointed(undefined)
	const karteRef = React.useRef<HTMLElement>(null)
	const legendeRef = React.useRef<HTMLDivElement>(null)
	const planRef = React.useRef<HTMLDivElement>(null)

	// What lies on the stage and hides the sheet there.
	function readCovers() {
		const stage = areaRef.current
		const cards = [legendeRef, karteRef].flatMap((ref) => boxOnStage(ref.current, stage))
		const plan = boxOnStage(planRef.current, stage)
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
		coversState: isLegendeOpen,
		targetRoom: FRAME_ROOM,
	})
	const { areaRef, areaProps, show, isFitted, isWhole, visible } = pictureZoom
	const { steadyScale, visibleScale: scale } = pictureZoom
	const keptFocus = useKeptFocus(areaRef)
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
	// A Verweis and a label of the Lesegang are never picked together: the address has one of them.
	const pickedNodeIds = chosen?.nodeIds ?? selected?.nodeIds ?? []
	// The one that is in view. The address can have changed to another label since the pick.
	const shownNodeId =
		pickedNodeIds.find((id) => id === (chosen ? chosenNodeId : current?.nodeId)) ??
		pickedNodeIds.at(0)
	const pickedBoxes = scene.nodes.filter(({ id }) => pickedNodeIds.includes(id)).map(boundsOf)

	const showPicked = React.useEffectEvent(() => {
		const node = scene.nodes.find(({ id }) => id === shownNodeId)
		if (node) show(boundsOf(node), comfortableScale(node, look))
	})

	// The address can name a label before the stage has a size to show it in.
	const isMeasured = scale !== undefined
	React.useEffect(() => {
		if (isMeasured) showPicked()
	}, [isMeasured, selectedKey, chosenKey, shownNodeId])

	const places =
		blickpunkt &&
		visible &&
		scale !== undefined &&
		placeBlickpunkte(blickpunkt, nextBlickpunkt, scene, visible, scale, pictureZoom.covers)
	const numbers = places ? [...places.current, ...(places.next ? [places.next] : [])] : []
	// A picked sign or label is what the reader looks for now, on the whole drawing.
	const pickedKind = hasLegende ? kind : undefined
	const shown = pickedKind || selected || chosen ? undefined : blickpunkt
	const drawnIds = shown?.drawn && new Set(shown.drawn)

	// What the reader points at, and the chosen label beside it. The same array until one of them
	// changes: the whole drawing gets it.
	const pointedKeys = pointed?.keys
	// eslint-disable-next-line restrictions/memoization-syntax -- measured on Abbildung 5-3 in the dev build with a chosen label: a step of the arrow keys takes 7ms with it, 10ms without
	const lit = React.useMemo(() => {
		const keys = [...(pointedKeys ?? []), ...(chosenKey === undefined ? [] : [chosenKey])]
		if (keys.length === 0) return undefined
		return beschriftungen.filter(({ key }) => keys.includes(key)).flatMap(({ nodeIds }) => nodeIds)
	}, [beschriftungen, chosenKey, pointedKeys])
	// What the card marks: a picked Verweis has its word there too, also after a tap.
	const markedKeys = [
		...(pointedKeys ?? []),
		...beschriftungen
			.filter(({ nodeIds }) => nodeIds.some((id) => selected?.nodeIds.includes(id)))
			.map(({ key }) => key),
	]
	const verweisNodeIds = new Set(isVerweiseOn ? verweise.flatMap(({ nodeIds }) => nodeIds) : [])

	function isDrawn({ id }: { id: string }) {
		return !drawnIds || drawnIds.has(id)
	}

	// An outlined Verweis is a button of its own on the same place.
	function isChoosable(node: SceneNode) {
		return isDrawn(node) && !verweisNodeIds.has(node.id)
	}

	function handleKindChange(next: KarteiKind | undefined) {
		setPick({ kind: next, nummer })
	}

	function handleVerweiseToggle() {
		setChoice({ hash, isVerweiseOn: !isVerweiseOn })
	}

	// The other place of a label that stands on the sheet twice: a pick there moves the view to it.
	function isOtherPlace(nodeId: string | undefined) {
		return nodeId !== undefined && nodeId !== shownNodeId
	}

	// Picked again, a label is released.
	function handleVerweisSelect(key: string, nodeId?: string) {
		const isReleased = key === selectedKey && !isOtherPlace(nodeId)
		if (chosen) setPlace({ nummer })
		setChoice({
			hash: window.location.hash,
			isVerweiseOn: true,
			...(!isReleased && { key, nodeId }),
		})
	}

	// Returns what ends it, unless the reader points at something else by then.
	function handlePoint(keys: readonly string[]) {
		const next = { keys, nummer }
		setPointed(next)
		return () => setPointed((now) => (now === next ? undefined : now))
	}

	function handleNodePoint(nodeId: string) {
		const beschriftung = beschriftungen.find(({ nodeIds }) => nodeIds.includes(nodeId))
		return beschriftung && handlePoint([beschriftung.key])
	}

	// The address has the label beside the Blickpunkt. The view leaves a picked Verweis for it; the
	// outlines stay as they are.
	function choose(key: string | undefined, nodeId?: string) {
		setPlace({ nummer, key })
		setChosenNodeId(nodeId)
		setChoice({ hash: window.location.hash, isVerweiseOn })
	}

	// Chosen again, a label is released.
	function handleBeschriftungSelect(keys: readonly string[], nodeId?: string) {
		const isChosen = chosenKey !== undefined && keys.includes(chosenKey)
		choose(isChosen && !isOtherPlace(nodeId) ? undefined : keys[0], nodeId)
	}

	function handleBeschriftungRelease() {
		choose(undefined)
		// The button is gone, and the focus with it.
		areaRef.current?.focus({ preventScroll: true })
	}

	// The picture leaves a picked Verweis for the Blickpunkt or for "Frei"; the outlines stay as they are.
	function releaseVerweis() {
		setChoice({ hash: window.location.hash, isVerweiseOn })
	}

	function handleFreiChange(next: boolean) {
		if (chosen) setPlace({ nummer })
		setFreiFrom(next ? { nummer } : undefined)
		setPick(undefined)
		releaseVerweis()
		pictureZoom.showTarget()
	}

	function handleBlickpunktChange(next: number | undefined) {
		setPlace({ nummer: next })
		releaseVerweis()
		// The current one can be picked again, to come back to it from another part of the sheet.
		pictureZoom.showTarget()
	}

	function handleStep(step: -1 | 1) {
		const next = (nummer ?? 0) + step
		if (next >= 0 && next <= blickpunkte.length) handleBlickpunktChange(next || undefined)
	}

	function handleNext() {
		handleStep(1)
		// The mark is gone after the last one, and the focus with it.
		areaRef.current?.focus({ preventScroll: true })
	}

	function handleFundstelle(next: number) {
		handleBlickpunktChange(next)
		areaRef.current?.focus({ preventScroll: true })
	}
	// A narrow window has no room for both cards and the stage. This one says where the chosen label
	// is named.
	const isKarteCovered = isVerweiseOn && !chosen
	// Without the card in view a step would change what the reader can't see.
	const hasStepKeys = isLed && (isWide || !isKarteCovered)
	useStepKeys(hasStepKeys ? handleStep : undefined)

	function handleKeyDown(event: React.KeyboardEvent) {
		// These step through the Lesegang; with Shift they move the sheet.
		if (hasStepKeys && stepOf(event) !== undefined) return
		pictureZoom.handleKeyDown(event)
	}

	// On the stage in a wide window, among the controls in a narrow one.
	const legende = {
		kinds,
		kind,
		onKindChange: handleKindChange,
		isOpen: isLegendeOpen,
		onOpenChange: setIsLegendeOpen,
	}
	const plan = visible && { still, imageBase, look, visible, framed: blickpunkt?.framed }

	return (
		<>
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-5 py-2 md:px-6 lg:gap-y-3 lg:py-3">
				{children}
				<div
					data-pagefind-ignore=""
					className="flex max-w-full flex-wrap items-center gap-1.5 text-sm md:gap-x-3 lg:gap-x-6 lg:gap-y-3 noscript:hidden"
				>
					{verweise.length > 0 && (
						<Button
							variant={isVerweiseOn ? 'secondary' : 'outline'}
							size="lg"
							aria-pressed={isVerweiseOn}
							onClick={handleVerweiseToggle}
							// Beside the zoom buttons in a narrow window: the switches fill the first line.
							className="order-1 h-11 px-2 aria-pressed:border-foreground lg:order-none lg:h-9 lg:px-2.5"
						>
							{t('schaubild.verweise', { n: verweise.length })}
						</Button>
					)}
					{hasLesegang && <LesegangSwitch isFrei={isFrei} onFreiChange={handleFreiChange} />}
					<LookSwitch look={look} onLookChange={handleLookChange} />
					{!isWide && hasLegende && (
						// The exported page doesn't know the window yet; a wide one has the legend on the stage.
						<Legende {...legende} layout="zeile" className="lg:hidden" />
					)}
					<ZoomLeiste pictureZoom={pictureZoom} hasFit onKeyDown={handleKeyDown} />
					{!isWide && plan && <BlattPlan {...plan} layout="zeile" className="order-2" />}
				</div>
			</div>
			<div className="flex min-h-0 flex-1 flex-col lg:flex-row">
				<div className="relative isolate flex min-w-0 flex-1 flex-col">
					<div className="relative flex min-h-48 flex-1 basis-48 lg:basis-0">
						<div
							ref={areaRef}
							data-slot="buehne"
							role="group"
							aria-label={t(hasStepKeys ? 'schaubild.buehne.lesegang' : 'schaubild.buehne')}
							className={cn(
								'relative min-w-0 flex-1 touch-none overflow-hidden outline-none select-none',
								// The focus ring lies over the sheet, which would cover one of the stage itself.
								'after:pointer-events-none after:absolute after:inset-0 after:ring-ring after:ring-inset focus-visible:after:ring-3',
								!isFitted && 'cursor-grab active:cursor-grabbing',
							)}
							{...areaProps}
							{...keptFocus}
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
								lit={lit}
								{...(visible && {
									viewBox: `${visible.x} ${visible.y} ${visible.width} ${visible.height}`,
								})}
								data-pagefind-ignore=""
								className="absolute inset-0"
							/>
							{beschriftungen.length > 0 && visible && scale !== undefined && (
								<BeschriftungMarken
									nodes={scene.nodes}
									beschriftungen={beschriftungen}
									chosen={chosenKey}
									lit={new Set(lit)}
									isActive={isChoosable}
									onPoint={handlePoint}
									onSelect={handleBeschriftungSelect}
									visible={visible}
									scale={scale}
									covers={pictureZoom.covers}
								/>
							)}
							{isVerweiseOn && visible && scale !== undefined && (
								<VerweisMarken
									nodes={scene.nodes.filter(isDrawn)}
									verweise={verweise}
									selected={selectedKey}
									onSelect={handleVerweisSelect}
									onPoint={handleNodePoint}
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
										...pickedBoxes.map((box) => boxOnArea(box, visible, scale)),
										...numbers,
									]}
								/>
							)}
							{isWide && plan && (
								<BlattPlan
									{...plan}
									cardRef={planRef}
									// Drawn before the first zoom, which would wait for it otherwise. Invisible, not
									// hidden: its words are measured to fit their forms.
									className={cn(isWhole && 'invisible')}
								/>
							)}
						</div>
						{/* Beside the zoom area, not in it: there the wheel, a drag and the arrow keys move the sheet. */}
						{isWide && hasLegende && (
							<Legende
								{...legende}
								cardRef={legendeRef}
								// Open, it ends above the highest Lesekarte.
								className={cn(isLed && 'bottom-2/3')}
							/>
						)}
					</div>
					{lesegang && (
						// Below the stage in a narrow window. In a wide one it lies over its bottom left corner
						// and ends before the middle, as the legend does: the right half belongs to the plan.
						<div
							// Still mounted, so that it is as the reader left it when they come back from "Frei".
							hidden={isFrei}
							className={cn(
								isKarteCovered ? 'hidden' : 'contents',
								'lg:pointer-events-none lg:absolute lg:inset-y-2 lg:right-1/2 lg:left-2 lg:flex lg:items-end lg:pr-2',
							)}
						>
							<Lesekarte
								ref={karteRef}
								lesegang={lesegang}
								current={nummer}
								visited={visited}
								onBlickpunktChange={handleBlickpunktChange}
								onStep={handleStep}
								{...(beschriftungen.length > 0 && {
									bezug: {
										pointed: markedKeys,
										chosen: chosenKey,
										onPoint: handlePoint,
										onSelect: handleBeschriftungSelect,
									},
								})}
								fundstellen={
									chosen && {
										beschriftung: chosen,
										onBlickpunktSelect: handleFundstelle,
										onRelease: handleBeschriftungRelease,
									}
								}
								// Below the stage its height doesn't follow its text, or the picture would move with every
								// step. The band of a chosen label needs room beside the text. Folded it is one line.
								className="min-h-0 flex-1 basis-44 border-t data-folded:flex-none not-data-folded:data-fundstellen:min-h-60 lg:pointer-events-auto lg:max-h-3/5 lg:w-full lg:max-w-152 lg:flex-initial lg:rounded-lg lg:border lg:not-data-folded:data-fundstellen:min-h-0 noscript:flex-none"
							/>
						</div>
					)}
				</div>
				{isVerweiseOn && (
					<VerweisKarte className={cn(chosen && 'hidden lg:block')}>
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
