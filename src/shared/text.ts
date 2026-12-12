/**
 * Folding one description onto one catalog line.
 *
 * Three modules had their own copy of this — `features/skills/catalog.ts`,
 * `features/context/shadow.ts` and `features/context/tools.ts` — and they had
 * already drifted: two capped with `...` and one with `…`, so the same skill
 * could render differently depending on which surface printed it. dsh's own
 * catalog uses `...`, and a row we publish sits directly beside one of its
 * rows, so that is the form to keep.
 * @module
 */

/** Line width dsh caps a catalog description at; ours must not exceed it. */
export const CATALOG_LINE_MAX = 500

/**
 * Fold a description onto one line, capped the way dsh caps its own.
 *
 * `description: |` keeps its newlines, and a single such entry could push blank
 * lines through the middle of a skill list. Collapsing whitespace first is what
 * keeps the list readable; the cap keeps our row no longer than a host row.
 * @param value - the raw description, possibly multi-line.
 * @param maxLength - cap in characters, defaulting to {@link CATALOG_LINE_MAX}.
 * @returns a single trimmed line, ellipsised when it had to be cut.
 */
export function oneLine(value: string, maxLength: number = CATALOG_LINE_MAX): string {
  const flat = value.replace(/\s+/g, ' ').trim()
  return flat.length <= maxLength ? flat : `${flat.slice(0, maxLength - 3)}...`
}
