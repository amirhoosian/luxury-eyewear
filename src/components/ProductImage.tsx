"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { ArrowClockwise } from "@phosphor-icons/react";

type ProductImageProps = Omit<ImageProps, "src" | "alt" | "onError" | "onLoad"> & {
  src: string;
  alt: string;
  productName?: string;
  fallbackLabel?: string;
};

function ProductImageState({ src, alt, productName, fallbackLabel, className, ...props }: ProductImageProps & { fallbackLabel: string }) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const retry = () => {
    setIsLoading(true);
    setHasError(false);
    setRetryCount((count) => count + 1);
  };

  return (
    <span className={`product-image ${hasError ? "has-error" : ""}`} aria-busy={isLoading}>
      {!hasError && (
        <Image
          {...props}
          key={`${src}-${retryCount}`}
          className={className}
          src={src}
          alt={alt}
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
        />
      )}
      {isLoading && !hasError && <span className="image-skeleton" aria-hidden="true" />}
      {hasError && (
        <span className="image-fallback">
          <span className="image-fallback-mark" aria-hidden="true">O</span>
          <span className="image-fallback-label">{fallbackLabel}</span>
          {productName && <strong>{productName}</strong>}
          <button type="button" onClick={retry} aria-label={`تلاش دوباره برای تصویر ${productName ?? fallbackLabel}`}>تلاش دوباره <ArrowClockwise size={14} weight="regular" aria-hidden="true" /></button>
        </span>
      )}
    </span>
  );
}

export default function ProductImage({ fallbackLabel = "تصویر محصول", ...props }: ProductImageProps) {
  return <ProductImageState key={props.src} fallbackLabel={fallbackLabel} {...props} />;
}
