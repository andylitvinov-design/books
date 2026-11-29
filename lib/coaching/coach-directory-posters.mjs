const root = '/images/holistic-house/my-coach-motion/'
export const directoryPosterWidth = 320

// Intrinsic widths of the full images, used for high-DPR fallback.
// Mira and Samir reuse images already requested by the hero and coach rail.
export const originalDirectoryPosterWidths = Object.freeze({
  'alex-natural-calm-v2.webp': 480,
  'harry-soft-calm.webp': 360,
  'max-natural-calm-v2.webp': 480,
  'merlin-greeting-real-v2.webp': 768,
  'sofia-natural-calm-v2.webp': 480,
})

export function directoryPosterSrcSet(poster) {
  if (!poster?.startsWith(root)) return undefined
  const filename = poster.slice(root.length)
  const originalWidth = originalDirectoryPosterWidths[filename]
  if (!originalWidth) return undefined
  return `${root}directory-${directoryPosterWidth}/${filename} ${directoryPosterWidth}w, ${poster} ${originalWidth}w`
}
