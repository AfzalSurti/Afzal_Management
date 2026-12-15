"use client";

import { useState } from "react";

export function CopyLinkButton({ path }: { path: string }) {
  const [message, setMessage] = useState("Copy link");

  async function copy() {
    const address = window.location.origin + path;
    try {
      await navigator.clipboard.writeText(address);
      setMessage("Copied");
      setTimeout(() => setMessage("Copy link"), 2000);
    } catch {
      // Some browsers block copying. Let the person copy it by hand.
      window.prompt("Copy this link:", address);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="btn btn-quiet btn-small"
      aria-live="polite"
    >
      {message}
    </button>
  );
}
