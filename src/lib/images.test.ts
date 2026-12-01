import { getSelectedFiles, MAX_IMAGE_SIZE, validateImages } from '@/lib/images'

const MB = 1024 * 1024

/** A fake upload of the given size (the content does not matter) */
function image(name = 'photo.jpg', type = 'image/jpeg', size = 1024) {
  return new File([new Uint8Array(size)], name, { type })
}

const images = (count: number) => Array.from({ length: count }, (_, i) => image(`photo-${i}.jpg`))

describe('getSelectedFiles', () => {
  it('drops the empty file the browser sends when nothing is selected, and non-file values', () => {
    const photo = image()
    const emptyFile = new File([], '', { type: 'application/octet-stream' })

    expect(getSelectedFiles([photo, emptyFile, 'some text'])).toEqual([photo])
  })
})

describe('validateImages', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('accepts a %s image', (type) => {
    expect(validateImages([image('photo', type)])).toBeNull()
  })

  it('requires at least one image for a new product', () => {
    expect(validateImages([])).toBe('Please add at least one image.')
  })

  it('accepts no new files when the product already has images (edit page)', () => {
    expect(validateImages([], 2)).toBeNull()
  })

  describe('number of images', () => {
    it('accepts exactly 5 images', () => {
      expect(validateImages(images(5))).toBeNull()
    })

    it('rejects 6 images', () => {
      expect(validateImages(images(6))).toBe('A product can have at most 5 images.')
    })

    it('counts the images the product already has', () => {
      expect(validateImages(images(2), 3)).toBeNull() // 3 + 2 = 5
      expect(validateImages(images(3), 3)).toBe('A product can have at most 5 images.') // 3 + 3 = 6
    })
  })

  it.each(['image/gif', 'application/pdf'])('rejects a %s file and names it', (type) => {
    expect(validateImages([image('cat.gif', type)])).toBe('"cat.gif" is not a JPEG, PNG or WebP image.')
  })

  describe('file size', () => {
    it('accepts a file of exactly 2 MB', () => {
      expect(validateImages([image('big.jpg', 'image/jpeg', MAX_IMAGE_SIZE)])).toBeNull()
    })

    it('rejects a file 1 byte over 2 MB', () => {
      expect(validateImages([image('big.jpg', 'image/jpeg', MAX_IMAGE_SIZE + 1)])).toBe(
        '"big.jpg" is larger than 2 MB.',
      )
    })

    it('rejects files that are fine one by one but too large together', () => {
      const files = [image('a.jpg', 'image/jpeg', 1.9 * MB), image('b.jpg', 'image/jpeg', 1.9 * MB)]

      expect(validateImages(files)).toBe('The selected images are too large in total (max 3.5 MB per upload).')
    })
  })
})
