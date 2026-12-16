"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { formatEUR, spotsLabel, tourDateLabelWithYear } from "@/lib/format";
import { tourImagePath } from "@/lib/api";
import type { Tour } from "@/lib/types";

// Custom listbox so options can show photo/price/spots (a native select
// can't). Focus stays on the button via aria-activedescendant: arrows
// move, Enter selects, Escape closes.
export interface TourSelectProps {
  tours: readonly Tour[];
  value: string;
  onChange: (tourId: string) => void;
  invalid?: boolean;
  describedById?: string | undefined;
}

export function TourSelect({ tours, value, onChange, invalid, describedById }: TourSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const selectedIndex = Math.max(0, tours.findIndex((t) => t.id === value));
  const selected = tours[selectedIndex] ?? tours[0];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function openListbox() {
    setActiveIndex(selectedIndex);
    setOpen(true);
  }

  function selectIndex(index: number) {
    const tour = tours[index];
    if (tour) onChange(tour.id);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openListbox();
      }
      return;
    }
    switch (event.key) {
      case "Escape":
        // stopPropagation matters: the Sheet listens for Escape on
        // document and would close the whole drawer otherwise.
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        break;
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((i) => Math.min(tours.length - 1, i + 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(tours.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        selectIndex(activeIndex);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        break;
    }
  }

  if (!selected) return null;
  const activeTour = tours[activeIndex];

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        id="tour-select"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby="tour-label tour-select"
        {...(open && activeTour ? { "aria-activedescendant": `tour-option-${activeTour.id}` } : {})}
        {...(describedById ? { "aria-describedby": describedById } : {})}
        onClick={() => (open ? setOpen(false) : openListbox())}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left transition-colors hover:border-pine-700 ${
          invalid ? "border-danger" : "border-line"
        }`}
      >
        <Image
          src={tourImagePath(selected.id)}
          alt=""
          width={96}
          height={64}
          className="h-11 w-16 shrink-0 rounded-lg object-cover"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink">{selected.name}</span>
          <span className="block truncate text-xs text-muted">
            {tourDateLabelWithYear(selected)} · {selected.country}
          </span>
        </span>
        <span className="hidden shrink-0 text-right min-[480px]:block">
          <span className="block text-sm font-semibold text-ink">{formatEUR(selected.priceEUR)}</span>
          <span className={`block text-xs ${selected.remaining <= 0 ? "font-medium text-amber-bar" : "text-muted"}`}>
            {spotsLabel(selected.remaining)}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-labelledby="tour-label"
          className="absolute right-0 left-0 z-20 mt-2 max-h-80 overflow-y-auto rounded-xl border border-line bg-card py-1.5 shadow-xl"
        >
          {tours.map((tour, index) => {
            const isActive = index === activeIndex;
            const isSelected = tour.id === value;
            return (
              <li
                key={tour.id}
                id={`tour-option-${tour.id}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectIndex(index)}
                className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${isActive ? "bg-page" : ""}`}
              >
                <Image
                  src={tourImagePath(tour.id)}
                  alt=""
                  width={64}
                  height={44}
                  className="h-9 w-12 shrink-0 rounded-md object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{tour.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {tourDateLabelWithYear(tour)} · {tour.country}
                  </span>
                </span>
                <span className="shrink-0 text-right text-xs">
                  <span className="block font-semibold text-ink">{formatEUR(tour.priceEUR)}</span>
                  <span className={tour.remaining <= 0 ? "font-medium text-amber-bar" : "text-muted"}>
                    {spotsLabel(tour.remaining)}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
