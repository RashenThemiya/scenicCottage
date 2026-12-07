// Keyed by the original asset path to keep image changes independent of layouts.
// Replace an entry with public, embeddable Drive URLs for pre-sized WebP files:
// "/images/Hero/10.jpg": {
//   src: "PUBLIC_IMAGE_URL",
//   sources: [{ width: 640, url: "PUBLIC_SMALL_IMAGE_URL" }, { width: 1440, url: "PUBLIC_LARGE_IMAGE_URL" }],
//   width: 1440,
//   height: 960,
// },
// Keep private Drive API credentials out of this frontend.
export const imageData = {};
