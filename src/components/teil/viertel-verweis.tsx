import { WerkLink } from '@/components/werk/werk-link'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface ViertelVerweisProps {
	id: string
}

// The link from a district in the text of a Teil to its Viertel (issue #323), on
// a line of its own under the district's heading. An author writes it only for a
// confirmed match. It is no text of the source, so it is set in the interface font
// and stays out of the search index. The content graph has checked the ID
// (viertel-verweis.ts) before the build renders this.
function ViertelVerweis({ id }: ViertelVerweisProps) {
	const viertel = contentGraph().getViertel(id)
	if (!viertel) throw new Error(`ViertelVerweis: unknown Viertel ID: ${id}`)
	return (
		<WerkLink
			data-slot="viertel-verweis"
			data-pagefind-ignore=""
			href={viertel.url}
			className="font-sans"
		>
			{t('teil.zumViertel', { viertel: viertel.title })}
		</WerkLink>
	)
}

export { ViertelVerweis }
