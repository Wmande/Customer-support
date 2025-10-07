export default function imageLoader({ src }) {
  // Handle relative paths for different routing contexts
  if (src.startsWith('./')) {
    return src;
  }
  return src;
}