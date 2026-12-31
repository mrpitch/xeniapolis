import { cn } from 'cn'
import * as React from 'react'

import { BlickpunktLeiste } from '@/components/schaubild/blickpunkt-leiste'
import { BlickpunktNummer } from '@/components/schaubild/blickpunkt-nummer'
import { Fundstellen, type FundstellenProps } from '@/components/schaubild/fundstellen'
import { LeseText, type WortBezug } from '@/components/schaubild/lese-text'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { MonoLabel } from '@/components/ui/mono-label'
import { SatzLink } from '@/components/werk/satz-link'
import type { Blickpunkt } from '@/lib/content'
import { t } from '@/lib/dictionary'
import type { Tied } from '@/lib/schaubild'

// What the page of a Schaubild gets of a Blickpunkt.
type LesegangBlickpunkt = Tied<Omit<Blickpunkt, 'suchworte'>>

// How to read this picture, and its Blickpunkte. The card adds how a Lesegang works.
interface LesekarteLesegang {
	introduction: string
	blickpunkte: readonly LesegangBlickpunkt[]
}

interface LesekarteProps extends React.ComponentProps<'section'> {
	lesegang: LesekarteLesegang
	// The Blickpunkt in view, from 1; undefined for the introduction.
	current: number | undefined
	visited: ReadonlySet<number>
	onBlickpunktChange: (nummer: number | undefined) => void
	// To the next one or back to the one before, which is the introduction before the first.
	onStep: (step: -1 | 1) => void
	// What its words do to the labels in the picture; undefined if it names none.
	bezug?: WortBezug
	// The chosen label. The card says at which Blickpunkte the text names it.
	fundstellen?: Pick<FundstellenProps, 'beschriftung' | 'onBlickpunktSelect' | 'onRelease'>
}

// The introduction or a Blickpunkt. Only the current one is to be seen; a screen reader has
// them all, and so has a reader without JavaScript.
const PART_CLASS =
	'flex flex-col gap-3 not-aria-[current=step]:sr-only not-aria-[current=step]:noscript:not-sr-only'

const HEADING_CLASS = 'font-heading text-2xl text-foreground'

// The way to the sentence of the Werk a Blickpunkt opens with (issue #372). The title of a
// section can be longer than the card is wide.
function ImWerk({
	stelle: { title, url },
	className,
}: Pick<LesegangBlickpunkt, 'stelle'> & { className?: string }) {
	return (
		<SatzLink
			href={url}
			className={cn(
				'h-auto min-h-11 shrink text-left whitespace-normal md:h-auto lg:min-h-9',
				className,
			)}
		>
			{title === undefined
				? t('schaubild.lesegang.imWerkOhneTitel')
				: t('schaubild.lesegang.imWerk', { titel: title })}
		</SatzLink>
	)
}

// The Lesekarte (issue #368): it holds the Lesegang as ordinary text, a heading, the
// introduction and a list of Blickpunkte, and leads through it. Where it lies is up to the
// stage. Folded it is one line with the title and the way on (issue #369).
function Lesekarte({
	lesegang: { introduction, blickpunkte },
	current,
	visited,
	onBlickpunktChange: handleChange,
	onStep,
	bezug,
	fundstellen,
	className,
	...props
}: LesekarteProps) {
	const [isOpen, setIsOpen] = React.useState(true)
	// Stays as the reader left it from one Blickpunkt to the next.
	const [isSaetzeOpen, setIsSaetzeOpen] = React.useState(false)
	const bodyRef = React.useRef<HTMLDivElement>(null)
	const scrollerRef = React.useRef<HTMLDivElement>(null)
	const saetzeRef = React.useRef<HTMLQuoteElement>(null)
	const headingId = React.useId()
	const bodyId = React.useId()
	const saetzeId = React.useId()
	const count = blickpunkte.length
	const titles = blickpunkte.map((blickpunkt) => blickpunkt.title)
	const isIntroduction = current === undefined
	const title = isIntroduction
		? t('schaubild.lesegang.einleitung.titel')
		: blickpunkte[current - 1].title

	// From `lg` the text scrolls, below it the text together with the row under it.
	function scrollBody(top: number) {
		for (const { current: box } of [bodyRef, scrollerRef]) if (box) box.scrollTop = top
	}

	const scrollToChosen = React.useEffectEvent(() => {
		const body = bodyRef.current
		const frame = scrollerRef.current?.getBoundingClientRect()
		const word = body?.querySelector('[data-slot="wort"][aria-pressed="true"]')
		if (!body || !frame || !word) return
		const box = word.getBoundingClientRect()
		const isInView = box.top >= frame.top && box.bottom <= frame.bottom
		if (isInView) return
		const top = box.top - body.getBoundingClientRect().top + body.scrollTop
		scrollBody(top - (frame.height - box.height) / 2)
	})

	React.useLayoutEffect(() => {
		scrollBody(0)
	}, [current])

	// Chosen in the picture, the word can stand below the edge of a low card, or in a folded one.
	const chosenKey = bezug?.chosen
	React.useLayoutEffect(() => {
		if (isOpen && chosenKey !== undefined) scrollToChosen()
	}, [chosenKey, isOpen])

	// In a low card the sentences would open below its edge.
	React.useLayoutEffect(() => {
		if (isSaetzeOpen && saetzeRef.current) scrollBody(saetzeRef.current.offsetTop)
	}, [isSaetzeOpen])

	function handleBack() {
		onStep(-1)
	}

	function handleNext() {
		onStep(1)
	}

	function handleFold() {
		setIsOpen((open) => !open)
	}

	function handleSaetze() {
		setIsSaetzeOpen((open) => !open)
	}

	// Whether the text of the Blickpunkt names one of the labels in its sentences alone.
	function isOnlyInSaetzen(nummer: number, labels: readonly string[]) {
		const { lesehilfe, saetze } = blickpunkte[nummer - 1]
		const [isInLesehilfe, isInSaetzen] = [lesehilfe, saetze.flat()].map((stuecke) =>
			stuecke.some(({ keys }) => keys?.some((key) => labels.includes(key))),
		)
		return isInSaetzen && !isInLesehilfe
	}

	// The word of what the reader points at in the picture is out of sight.
	const isWordFolded =
		!isIntroduction && !isSaetzeOpen && isOnlyInSaetzen(current, bezug?.pointed ?? [])

	// The reader goes there for the word, so the text that has it is open.
	function handleFundstelle(nummer: number) {
		setIsOpen(true)
		if (fundstellen && isOnlyInSaetzen(nummer, [fundstellen.beschriftung.key])) {
			setIsSaetzeOpen(true)
		}
		fundstellen?.onBlickpunktSelect(nummer)
	}

	return (
		<section
			data-slot="lesekarte"
			data-pagefind-ignore=""
			data-folded={!isOpen || undefined}
			data-fundstellen={fundstellen ? '' : undefined}
			aria-labelledby={headingId}
			className={cn('group/lesekarte flex flex-col bg-card text-card-foreground', className)}
			{...props}
		>
			<h2 id={headingId} className="sr-only">
				{t('schaubild.lesegang')}
			</h2>
			<p role="status" className="sr-only">
				{current !== undefined &&
					t('schaubild.lesegang.standTitel', {
						n: current,
						count,
						titel: title,
					})}
			</p>
			<div className="flex flex-col gap-2 border-b px-4 py-2 noscript:hidden">
				<div className="flex items-center gap-2">
					{/* The same number stands on the frame in the picture. */}
					{!isIntroduction && <BlickpunktNummer aria-hidden="true">{current}</BlickpunktNummer>}
					{isOpen ? (
						<MonoLabel tone="muted" aria-hidden="true" className="min-w-0 flex-1">
							{isIntroduction
								? t('schaubild.lesegang')
								: t('schaubild.lesegang.stand', { n: current, count })}
						</MonoLabel>
					) : (
						<p
							data-slot="lesekarte-titel"
							aria-hidden="true"
							className="min-w-0 flex-1 truncate font-heading text-lg"
						>
							{title}
						</p>
					)}
					<Button
						variant="ghost"
						size="icon-lg"
						className="size-11 lg:size-9 data-disabled:opacity-50"
						focusableWhenDisabled
						disabled={isIntroduction}
						aria-label={t(
							current === 1 ? 'schaubild.lesegang.zurEinleitung' : 'schaubild.lesegang.zurueck',
						)}
						onClick={handleBack}
					>
						<Icon iconName="arrowLeft" className="size-5" />
					</Button>
					{/* One button, which keeps the focus from the introduction to the last Blickpunkt. */}
					<Button
						variant={isIntroduction ? 'default' : 'ghost'}
						size={isIntroduction ? 'lg' : 'icon-lg'}
						className={cn('h-11 lg:h-9 data-disabled:opacity-50', !isIntroduction && 'w-11 lg:w-9')}
						focusableWhenDisabled
						disabled={current === count}
						aria-label={isIntroduction ? undefined : t('schaubild.lesegang.weiter')}
						onClick={handleNext}
					>
						{isIntroduction && t('schaubild.lesegang.beginnen')}
						<Icon
							iconName="arrowRight"
							data-icon={isIntroduction ? 'inline-end' : undefined}
							className="size-5"
						/>
					</Button>
					<Button
						variant="ghost"
						size="icon-lg"
						className="group/falten size-11 lg:size-9"
						aria-label={t('schaubild.lesegang.text')}
						aria-expanded={isOpen}
						aria-controls={bodyId}
						onClick={handleFold}
					>
						<Icon
							iconName="chevronDown"
							className="size-5 group-aria-[expanded=false]/falten:rotate-180"
						/>
					</Button>
				</div>
				{isOpen && (
					<BlickpunktLeiste
						titles={titles}
						current={current}
						visited={visited}
						onBlickpunktChange={handleChange}
						// A low card has no room for both, and the buttons of the band lead on as well.
						className="group-data-fundstellen/lesekarte:hidden lg:group-data-fundstellen/lesekarte:flex"
					/>
				)}
			</div>
			{/* Always there, so that a screen reader hears what a choice on the stage brought. Folded, the
			    card has it too. */}
			<div aria-live="polite" className="shrink-0 noscript:hidden">
				{fundstellen && (
					<Fundstellen
						{...fundstellen}
						titles={titles}
						current={current}
						onBlickpunktSelect={handleFundstelle}
						className="max-h-36 overflow-y-auto overscroll-contain border-b px-4 py-1 text-sm lg:py-2"
					/>
				)}
			</div>
			<div
				ref={scrollerRef}
				className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:overflow-visible"
			>
				<div
					ref={bodyRef}
					id={bodyId}
					hidden={!isOpen}
					// The keys scroll a long text only once it has the focus.
					role="group"
					aria-label={t('schaubild.lesegang.text')}
					tabIndex={0}
					className="relative shrink-0 px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset lg:min-h-0 lg:flex-1 lg:shrink lg:overflow-y-auto lg:overscroll-contain"
				>
					<div
						data-slot="lesegang-einleitung"
						aria-current={isIntroduction ? 'step' : undefined}
						className={PART_CLASS}
					>
						<h3 className={HEADING_CLASS}>{t('schaubild.lesegang.einleitung.titel')}</h3>
						<p className="text-base">{introduction}</p>
						<p className="text-base">{t('schaubild.lesegang.einleitung')}</p>
						{bezug && <p className="text-base">{t('schaubild.beschriftung.hinweis')}</p>}
					</div>
					<ol aria-label={t('schaubild.lesegang')} className="noscript:mt-6 noscript:space-y-6">
						{blickpunkte.map(({ title: titel, lesehilfe, saetze, stelle }, index) => {
							const nummer = index + 1
							const isCurrent = nummer === current
							// Only the one in view has buttons in its text: the others are out of sight.
							const ownBezug = isCurrent ? bezug : undefined
							return (
								<li
									key={nummer}
									data-slot="blickpunkt"
									aria-current={isCurrent ? 'step' : undefined}
									className={PART_CLASS}
								>
									<h3 className={HEADING_CLASS}>{titel}</h3>
									<div className="flex flex-col gap-1">
										<MonoLabel tone="muted">{t('schaubild.lesegang.lesehilfe')}</MonoLabel>
										<p className="text-base">
											<LeseText stuecke={lesehilfe} bezug={ownBezug} />
										</p>
									</div>
									{(!isCurrent || isSaetzeOpen) && (
										<div className="flex flex-col gap-1">
											<MonoLabel tone="muted">{t('schaubild.lesegang.wortlaut')}</MonoLabel>
											<blockquote
												{...(isCurrent && { ref: saetzeRef, id: saetzeId })}
												className="flex max-w-152 flex-col gap-3 font-serif text-lg"
											>
												{saetze.map((absatz, position) => (
													// eslint-disable-next-line restrictions/array-index-key -- a paragraph has no ID and never moves
													<p key={position}>
														<LeseText stuecke={absatz} bezug={ownBezug} />
													</p>
												))}
											</blockquote>
										</div>
									)}
									{/* With JavaScript the link stands below the text, for the current one only. */}
									<ImWerk stelle={stelle} className="hidden noscript:inline-flex" />
								</li>
							)
						})}
					</ol>
				</div>
				{/* Below the text and not in it: from `lg` the card grows upwards, so this stays under the
				    pointer, and it keeps the focus from one Blickpunkt to the next. */}
				{isOpen && !isIntroduction && (
					<div className="flex flex-wrap items-center justify-between gap-x-4 border-t px-2 py-1 noscript:hidden">
						<Button
							variant="ghost"
							size="lg"
							data-pointed={isWordFolded || undefined}
							className="group/saetze h-11 data-pointed:bg-primary data-pointed:text-primary-foreground lg:h-9"
							aria-expanded={isSaetzeOpen}
							aria-controls={isSaetzeOpen ? saetzeId : undefined}
							onClick={handleSaetze}
						>
							{t('schaubild.lesegang.saetze')}
							<Icon
								iconName="chevronDown"
								data-icon="inline-end"
								className="rotate-180 group-aria-expanded/saetze:rotate-0"
							/>
						</Button>
						<ImWerk stelle={blickpunkte[current - 1].stelle} className="px-2.5" />
					</div>
				)}
			</div>
		</section>
	)
}

export { Lesekarte, type LesekarteLesegang }
