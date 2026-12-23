import type * as React from 'react'

import { Annaeherung } from '@/components/ui/illustrations/annaeherung'
import { BesuchImZentrum } from '@/components/ui/illustrations/besuch-im-zentrum'
import { BesuchInDerUmgebung } from '@/components/ui/illustrations/besuch-in-der-umgebung'
import { EineWeltFuerMorgen } from '@/components/ui/illustrations/eine-welt-fuer-morgen'
import { ErsteAnnaeherung } from '@/components/ui/illustrations/erste-annaeherung'
import { Fuehrung } from '@/components/ui/illustrations/fuehrung'
import { Futursysteme } from '@/components/ui/illustrations/futursysteme'
import { Inszenierung } from '@/components/ui/illustrations/inszenierung'
import { Kontexte } from '@/components/ui/illustrations/kontexte'
import { MaerkteKooperation } from '@/components/ui/illustrations/maerkte-kooperation'
import { NetzwerkDerInnovatoren } from '@/components/ui/illustrations/netzwerk-der-innovatoren'
import { Potenziale } from '@/components/ui/illustrations/potenziale'
import { Wertschoepfung } from '@/components/ui/illustrations/wertschoepfung'
import { Zentrum } from '@/components/ui/illustrations/zentrum'
import { Zukunft } from '@/components/ui/illustrations/zukunft'

// Looked up by the place's own folder name, the last segment of its ID (8
// Viertel, Zentrum, 3 Themen, 3 Rundgänge), so content never names an
// illustration file (issue #28) and the drawing doesn't depend on where the
// place's area sits.
const illustrations = {
	annaeherung: Annaeherung,
	'maerkte-kooperation': MaerkteKooperation,
	kontexte: Kontexte,
	inszenierung: Inszenierung,
	zukunft: Zukunft,
	wertschoepfung: Wertschoepfung,
	potenziale: Potenziale,
	fuehrung: Fuehrung,
	zentrum: Zentrum,
	'eine-welt-fuer-morgen': EineWeltFuerMorgen,
	futursysteme: Futursysteme,
	'netzwerk-der-innovatoren': NetzwerkDerInnovatoren,
	'erste-annaeherung': ErsteAnnaeherung,
	'besuch-im-zentrum': BesuchImZentrum,
	'besuch-in-der-umgebung': BesuchInDerUmgebung,
} satisfies Record<string, React.ComponentType<{ label: string } & React.ComponentProps<'svg'>>>

type IllustrationName = keyof typeof illustrations

interface IllustrationProps extends React.ComponentProps<'svg'> {
	id: string
	label: string
}

// id comes from the content graph (a Viertel's, the Zentrum's, a Thema's or a Rundgang's own ID), not
// from a caller-written literal, so it can't be typed as a name —
// an unmatched id is a registry gap, not a possible caller mistake to permit
// silently.
function Illustration({ id, label, ...props }: IllustrationProps) {
	const IllustrationComponent = illustrations[id.split('/').at(-1) as IllustrationName]
	if (!IllustrationComponent) {
		throw new Error(`Illustration: no illustration registered for ID "${id}"`)
	}
	return <IllustrationComponent label={label} {...props} />
}

export { Illustration }
