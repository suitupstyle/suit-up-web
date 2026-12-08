/**
 * Prepares a body photo for 3DLOOK.
 *
 * - Applies the EXIF orientation, so a phone photo saved sideways arrives upright.
 * - Scales the long edge down to MAX_EDGE px instead of asking people to
 *   compress or screenshot large photos themselves.
 * - Re-encodes as JPEG, which also converts HEIC where the browser can decode it (Safari).
 * - Refuses landscape photos, where the whole body cannot fill the frame.
 */
export const MAX_EDGE = 1920
const JPEG_QUALITY = 0.9

export class PhotoError extends Error {}

export async function normalisePhoto(file: File): Promise<string> {
	if (!file.type.startsWith('image/') && !/\.(heic|heif)$/i.test(file.name)) {
		throw new PhotoError('Please choose a photo (JPEG, PNG, WebP or HEIC).')
	}

	let bitmap: ImageBitmap
	try {
		bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
	} catch {
		throw new PhotoError(
			"This photo format can't be opened in this browser. Take the photo again or use JPEG."
		)
	}

	if (bitmap.width > bitmap.height) {
		bitmap.close()
		throw new PhotoError(
			'Hold your phone upright (portrait) so your whole body fits in the photo.'
		)
	}

	const scale = Math.min(1, MAX_EDGE / bitmap.height)
	const canvas = document.createElement('canvas')
	canvas.width = Math.round(bitmap.width * scale)
	canvas.height = Math.round(bitmap.height * scale)
	const ctx = canvas.getContext('2d')
	if (!ctx) throw new PhotoError('Could not process this photo. Please try again.')
	ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
	bitmap.close()

	return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}
