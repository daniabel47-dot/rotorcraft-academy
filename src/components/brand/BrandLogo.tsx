"use client";

import React from "react";

export const BRAND_LOGO_SRC = "/rotorcraft-academy-logo.png";

export type BrandLogoSize = "xs" | "sm" | "md" | "lg" | "xl";
export type BrandLogoSurface = "light" | "dark" | "certificate";

interface BrandLogoProps {
  size?: BrandLogoSize;
  surface?: BrandLogoSurface;
  interactive?: boolean;
  className?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: "h-6 w-6 p-[1.5px]",
  sm: "h-8 w-8 p-[2px]",
  md: "h-9 w-9 sm:h-10 sm:w-10 p-[2px]",
  lg: "h-14 w-14 p-[3px]",
  xl: "h-20 w-20 p-1",
};

const SURFACE_CLASSES: Record<BrandLogoSurface, string> = {
  light:
    "brand-logo-surface ring-1 ring-indigo-900/15 shadow-sm",
  dark:
    "brand-logo-surface ring-2 ring-cyan-400/40 shadow-md",
  certificate:
    "brand-logo-surface ring-4 ring-amber-400/90 shadow-md print:shadow-none",
};

/**
 * Centralized dynamic Rotorcraft Academy emblem component.
 * Automatically maintains high contrast across light headers, dark sidebars,
 * Night Mode, and print-ready SACAA certificates.
 */
export function BrandLogo({
  size = "md",
  surface = "light",
  interactive = true,
  className = "",
  alt = "Rotorcraft Academy Logo",
}: BrandLogoProps) {
  return (
    <div
      className={`relative flex-shrink-0 rounded-full flex items-center justify-center overflow-hidden select-none ${
        SIZE_CLASSES[size]
      } ${SURFACE_CLASSES[surface]} ${
        interactive
          ? "transition-transform duration-300 ease-out group-hover:scale-105 hover:scale-105"
          : ""
      } ${className}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt={alt}
        className="h-full w-full object-contain block"
        draggable={false}
      />
    </div>
  );
}
