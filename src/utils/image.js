export function imageSource(name) {
  if (name?.startsWith('/assets/images/')) return name
  return `/assets/images/${name?.replace(/^assets\/images\//, '')}`
}

export function imageAttributes({ width, height, loading = 'lazy', decoding = 'async' } = {}) {
  return { width, height, loading, decoding }
}