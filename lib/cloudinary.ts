const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD ?? "jhlnq5h5";

/** Cloudinary delivery URL with automatic format and quality, limited to a maximum width. */
export function cld(publicId: string, width: number) {
  return `https://res.cloudinary.com/${CLOUD}/image/upload/f_auto,q_auto,c_limit,w_${width}/${publicId}`;
}

const WIDTHS = [480, 768, 1024, 1600, 2400];

export function cldSrcSet(publicId: string) {
  return WIDTHS.map((w) => `${cld(publicId, w)} ${w}w`).join(", ");
}

/**
 * Cropped delivery for hero frames. `g_auto` lets Cloudinary choose the focal point,
 * so the subject of the photograph stays in frame at every screen shape.
 */
export function cldFill(publicId: string, width: number, aspect: string) {
  return `https://res.cloudinary.com/${CLOUD}/image/upload/f_auto,q_auto,c_fill,g_auto,ar_${aspect},w_${width}/${publicId}`;
}

export function cldFillSrcSet(publicId: string, aspect: string, widths: number[]) {
  return widths.map((w) => `${cldFill(publicId, w, aspect)} ${w}w`).join(", ");
}
