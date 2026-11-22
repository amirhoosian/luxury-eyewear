import Image from "next/image";
import Link from "next/link";

type WordmarkProps = {
  href?: string;
  className?: string;
  ariaLabel?: string;
  /** Hide the N monogram and keep only the ONYX SHOP wordmark. */
  showIcon?: boolean;
};

/**
 * Shared ONYX SHOP wordmark. Uses the bright champagne logo on dark surfaces
 * and the darker logo in the light theme. The navbar passes showIcon={false}
 * to render the ONYX SHOP text only; auth pages keep the monogram + text.
 */
export default function Wordmark({
  href = "/",
  className = "",
  ariaLabel = "ONYX SHOP، صفحه اصلی",
  showIcon = true,
}: WordmarkProps) {
  const logoDark = showIcon ? "/onyx-logo.svg" : "/onyx-logo-text.svg";
  const logoLight = showIcon ? "/onyx-logo-light.svg" : "/onyx-logo-text-light.svg";
  return (
    <Link className={`wordmark ${className}`.trim()} href={href} aria-label={ariaLabel}>
      <Image
        className="wordmark-logo wordmark-logo-full wordmark-logo-dark"
        src={logoDark}
        alt=""
        aria-hidden="true"
        width={160}
        height={40}
        loading="eager"
      />
      <Image
        className="wordmark-logo wordmark-logo-full wordmark-logo-light"
        src={logoLight}
        alt=""
        aria-hidden="true"
        width={160}
        height={40}
        loading="eager"
      />
      <span className="wordmark-compact">
        {showIcon && (
          <Image src="/onyx-mark.svg" alt="" aria-hidden="true" width={32} height={32} loading="eager" />
        )}
        <span>ONYX SHOP</span>
      </span>
    </Link>
  );
}