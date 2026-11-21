import Image from "next/image";
import Link from "next/link";

type WordmarkProps = {
  href?: string;
  className?: string;
  ariaLabel?: string;
};

/**
 * Shared ONYX SHOP wordmark. Uses the bright champagne logo on dark surfaces
 * and the darker logo in the light theme; collapses to the monogram + text on
 * narrow screens. Keep this identical in the navbar, auth pages and footer.
 */
export default function Wordmark({
  href = "/",
  className = "",
  ariaLabel = "ONYX SHOP، صفحه اصلی",
}: WordmarkProps) {
  return (
    <Link className={`wordmark ${className}`.trim()} href={href} aria-label={ariaLabel}>
      <Image
        className="wordmark-logo wordmark-logo-full wordmark-logo-dark"
        src="/onyx-logo.svg"
        alt=""
        aria-hidden="true"
        width={160}
        height={40}
        loading="eager"
      />
      <Image
        className="wordmark-logo wordmark-logo-full wordmark-logo-light"
        src="/onyx-logo-light.svg"
        alt=""
        aria-hidden="true"
        width={160}
        height={40}
        loading="eager"
      />
      <span className="wordmark-compact">
        <Image src="/onyx-mark.svg" alt="" aria-hidden="true" width={32} height={32} loading="eager" />
        <span>ONYX SHOP</span>
      </span>
    </Link>
  );
}