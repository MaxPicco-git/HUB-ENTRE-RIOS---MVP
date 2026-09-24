"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { track } from "@/lib/analytics";

export function TrackedLink({ ctaId, location, onClick, ...props }: ComponentProps<typeof Link> & { ctaId: string; location: string }) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        track("cta_click", { cta_id: ctaId, location });
        onClick?.(e);
      }}
    />
  );
}
