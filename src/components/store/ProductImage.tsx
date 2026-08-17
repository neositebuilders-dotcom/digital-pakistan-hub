import { useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackText?: string;
}

/**
 * Product thumbnail/preview image.
 *
 * - Real images always fill their container: `object-cover` is applied last so
 *   no caller class can accidentally letterbox or stretch the image.
 * - If the image is missing or fails to load, a branded gradient placeholder
 *   fills the same space instead of leaving a blank area.
 */
export function ProductImage({ src, alt, className, imgClassName, fallbackText }: Props) {
  const [failed, setFailed] = useState(false);
  const text = fallbackText ?? alt?.charAt(0) ?? "P";

  if (!src || failed) {
    return (
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-teal-600 via-emerald-700 to-teal-950",
          className,
        )}
        role="img"
        aria-label={alt}
      >
        {/* soft decorative circles so the placeholder never looks flat */}
        <div className="pointer-events-none absolute -right-8 -top-10 size-32 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-12 -left-8 size-40 rounded-full bg-white/10" />
        <span className="relative text-5xl font-bold tracking-tight text-white/90 drop-shadow-sm">
          {text}
        </span>
        <span className="absolute bottom-2.5 right-3 text-[9px] font-semibold uppercase tracking-[0.3em] text-white/50">
          Habitzy
        </span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
      className={cn(imgClassName, className, "block select-none object-cover")}
    />
  );
}
