import { createDialogHandle } from '@/components/ui/dialog'

// Shared between the two detached triggers (Werkzeugleiste, desktop and
// mobile) and the one SearchDialog mounted in SiteShell (Base UI Dialog
// handles, ADR-0006 "first item of the Werkzeugleiste in both Header
// variants"). A module-level singleton: created once when this module first
// loads, so every importer gets the same handle.
const searchDialogHandle = createDialogHandle()

export { searchDialogHandle }
