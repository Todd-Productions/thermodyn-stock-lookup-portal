"use client";

import { useState } from "react";

export function CopyableCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleClick() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Click to copy"
      className="cursor-pointer rounded font-mono text-foreground underline decoration-dotted underline-offset-4 hover:text-primary"
    >
      {copied ? "Copied!" : code}
    </button>
  );
}
