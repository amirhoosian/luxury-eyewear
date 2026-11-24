import { redirect } from "next/navigation";

/**
 * The public virtual try-on studio is temporarily unavailable.
 * Keep the implementation (`src/components/tryon/TryOnStudio.tsx`) for a future
 * release, but send visitors to the Coming Soon announcement instead of
 * exposing a broken camera experience.
 */
export default function TryOnPage(): never {
  redirect("/#try-on");
}
