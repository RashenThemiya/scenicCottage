import { assetUrl, getImageProps } from "@/lib/images";

export default function Image({ src, alt = "", fill, priority, sizes = "100vw", quality, className = "", style, onLoad, onError, ...props }) {
  const imageProps = getImageProps(src);
  const fallbackSrc = assetUrl(typeof src === "string" ? src : src?.src);
  return (
    <img
      {...imageProps}
      alt={alt}
      className={className}
      style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      sizes={sizes}
      {...props}
      onLoad={onLoad}
      onError={(event) => {
        if (imageProps.src !== fallbackSrc && event.currentTarget.dataset.fallback !== "true") {
          event.currentTarget.dataset.fallback = "true";
          event.currentTarget.removeAttribute("srcset");
          event.currentTarget.src = fallbackSrc;
        }
        onError?.(event);
      }}
    />
  );
}
