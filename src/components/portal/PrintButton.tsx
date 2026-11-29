"use client";

import { Icon } from "@/components/icons";
import { buttonClass } from "@/components/ui";

export function PrintButton({ label = "Print / Save PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={buttonClass("ink", "print:hidden")}>
      <Icon name="download" className="h-4 w-4" /> {label}
    </button>
  );
}
