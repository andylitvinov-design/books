import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {directoryPosterWidth, originalDirectoryPosterWidths} from '../lib/coaching/coach-directory-posters.mjs'

const root = fileURLToPath(new URL('../public/images/holistic-house/my-coach-motion/', import.meta.url))
const directory = join(root, 'directory-' + directoryPosterWidth)
await mkdir(directory, {recursive: true})

for (const [filename, originalWidth] of Object.entries(originalDirectoryPosterWidths)) {
  const source = sharp(join(root, filename))
  const metadata = await source.metadata()
  if (metadata.width !== originalWidth) throw new Error('Unexpected directory poster width for ' + filename)
  await source.resize({width: directoryPosterWidth, withoutEnlargement: true})
    .webp({quality: 85, effort: 6}).toFile(join(directory, filename))
}
