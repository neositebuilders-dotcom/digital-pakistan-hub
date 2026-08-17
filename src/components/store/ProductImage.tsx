import { useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackText?: string;
}

export function ProductImage({ src, alt, className, imgClassName, fallbackText }: Props) {
  const [failed, setFailed] = useState(false);
  const text = fallbackText ?? alt?.charAt(0) ?? "P";

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-stone-100 text-emerald-900/50",
          className,
        )}
        aria-label={alt}
      >
        <span className="text-4xl font-bold tracking-tight">{text}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("object-cover", imgClassName, className)}
    />
  );
}
