import { imageData } from "@/data/images";
import { optimizedImages } from "@/data/optimizedImages";

// Prefixes site-root paths (those starting with "/") with Vite's base so they also work
// when the site is served from a sub-folder, e.g. GitHub Pages "/repo-name/".
export function assetUrl(url) {
  if (typeof url !== "string" || !url.startsWith("/") || url.startsWith("//")) return url;
  return import.meta.env.BASE_URL.replace(/\/$/, "") + url;
}

export function getImageProps(source) {
  const original = typeof source === "string" ? source : source?.src;
  const image = imageData[original] || optimizedImages[original];
  if (!image) return { src: assetUrl(original) };
  return {
    src: assetUrl(image.src || original),
    srcSet: image.sources?.map(({ width, url }) => `${assetUrl(url)} ${width}w`).join(", "),
    width: image.width,
    height: image.height,
  };
}
