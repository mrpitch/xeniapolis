import { vermerkeOf } from '@/components/werk/vermerke-of'
import type { Teil } from '@/lib/content'

function TeilVermerke({ teil }: { teil: Teil }) {
	return vermerkeOf(teil).map((line) => (
		<p key={line} data-slot="teil-vermerk" className="text-sm text-muted-foreground">
			{line}
		</p>
	))
}

export { TeilVermerke }
