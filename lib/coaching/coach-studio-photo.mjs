export const COACH_STUDIO_PHOTO_MAX_BYTES = 850_000
const formatByType = {'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp'}
const sizes = {card: [224, 224, 70_000], portrait: [600, 800, 150_000]}

export async function prepareCoachStudioPhoto(file, focus) {
  const format = Object.hasOwn(formatByType, file?.type) ? formatByType[file.type] : null
  if (!format || typeof file.arrayBuffer !== 'function' || file.size < 128 ||
    file.size > COACH_STUDIO_PHOTO_MAX_BYTES || ![focus?.x, focus?.y].every(value =>
      Number.isFinite(value) && value >= 0 && value <= 1)) throw Error('INVALID_PHOTO')

  try {
    const {default: sharp} = await import('sharp')
    const source = sharp(Buffer.from(await file.arrayBuffer()), {limitInputPixels: 20_000_000, failOn: 'error'})
    const metadata = await source.metadata()
    if (metadata.format !== format || (metadata.pages ?? 1) !== 1) throw Error('INVALID_PHOTO')

    // Apply orientation before calculating both crops, then discard all source metadata.
    const {data, info} = await source.autoOrient().resize(1600, 1600, {fit: 'inside', withoutEnlargement: true})
      .raw().toBuffer({resolveWithObject: true})

    const variants = await Promise.all(Object.entries(sizes).map(async ([name, [width, height, limit]]) => {
      const cropWidth = Math.floor(Math.min(info.width, info.height * width / height))
      const cropHeight = Math.floor(Math.min(info.height, info.width * height / width))
      if (cropWidth < 128 || cropHeight < 128) throw Error('INVALID_PHOTO')
      const offset = (sourceSize, cropSize, center) =>
        Math.round(Math.max(0, Math.min(sourceSize - cropSize, sourceSize * center - cropSize / 2)))
      const image = sharp(data, {raw: {width: info.width, height: info.height, channels: info.channels}})
        .extract({left: offset(info.width, cropWidth, focus.x), top: offset(info.height, cropHeight, focus.y),
          width: cropWidth, height: cropHeight})
        .resize(width, height)
      for (const quality of [82, 70, 55]) {
        const bytes = await image.clone().webp({quality}).toBuffer()
        if (bytes.length <= limit) return [name, bytes]
      }
      throw Error('INVALID_PHOTO')
    }))
    return Object.fromEntries(variants)
  } catch {
    throw Error('INVALID_PHOTO')
  }
}
