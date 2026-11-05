"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";

export default function SearchOverlay({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onClose();
    router.push(`/products?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="search-layer" role="dialog" aria-modal="true" aria-label="جستجو در محصولات">
      <button className="search-backdrop" type="button" aria-label="بستن جستجو" onClick={onClose} />
      <form className="search-box" onSubmit={submit}>
        <MagnifyingGlass size={20} weight="regular" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="نام فریم، دسته یا برند را جستجو کنید…"
          aria-label="جستجو در محصولات"
        />
        <button className="search-close" type="button" onClick={onClose} aria-label="بستن جستجو"><X size={18} weight="regular" aria-hidden="true" /></button>
      </form>
    </div>
  );
}
