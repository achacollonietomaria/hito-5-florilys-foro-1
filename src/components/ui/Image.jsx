import { imageAttributes, imageSource } from '../../utils/image.js'

export default function Image({ src, alt, width, height, loading, decoding, ...props }) {
  return <img src={imageSource(src)} alt={alt} {...imageAttributes({ width, height, loading, decoding })} {...props} />
}