import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Layers } from "lucide-react";
import { CONTENT_TYPE_OPTIONS, type CardProps } from "../config";
import { DynamicIcon } from "./svg/logos";

type FilterValue = CardProps["type"] | "all";

const typeOptions = ["all", ...Object.keys(CONTENT_TYPE_OPTIONS)] as FilterValue[];
const mobileQuickTypes = ["all", "document"] as const;

function typeLabel(type: FilterValue) {
    return type === "all" ? "All types" : CONTENT_TYPE_OPTIONS[type];
}

function TypeLogo({ type }: { type: FilterValue }) {
    return (
        <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center [&>svg]:size-4 [&>svg]:rounded-sm">
            {type === "all" ? <Layers /> : <DynamicIcon type={type} />}
        </span>
    );
}

export function ContentTypeFilter({ value, onChange }: { value: FilterValue; onChange: (type: FilterValue) => void }) {
    const disclosure = useRef<HTMLDetailsElement>(null);
    const trigger = useRef<HTMLElement>(null);
    const [open, setOpen] = useState(false);
    const platformSelected = value !== "all" && value !== "document";

    useEffect(() => {
        if (!open) return;
        const details = disclosure.current;
        if (!details) return;

        function closeOnOutsidePress(event: PointerEvent) {
            if (details && event.target instanceof Node && !details.contains(event.target)) {
                details.open = false;
            }
        }

        document.addEventListener("pointerdown", closeOnOutsidePress);
        return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
    }, [open]);

    function closeAndFocus() {
        if (disclosure.current) disclosure.current.open = false;
        trigger.current?.focus();
    }

    return (
        <div className="max-md:grid max-md:w-full max-md:grid-cols-3 max-md:gap-0.5 max-md:rounded-xl max-md:bg-surface-muted max-md:p-1">
            {mobileQuickTypes.map((type) => (
                <button
                    key={type}
                    type="button"
                    aria-pressed={value === type}
                    className="min-h-10 rounded-lg px-1 text-xs text-text-secondary hover:bg-hover aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-text-primary aria-pressed:shadow-xs md:hidden"
                    onClick={() => onChange(type)}
                >
                    {typeLabel(type)}
                </button>
            ))}
            <details
                ref={disclosure}
                className="group relative"
                onToggle={(event) => setOpen(event.currentTarget.open)}
                onBlur={(event) => {
                    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
                        event.currentTarget.open = false;
                    }
                }}
                onKeyDown={(event) => {
                    if (event.key === "Escape" && disclosure.current?.open) {
                        event.preventDefault();
                        closeAndFocus();
                    }
                }}
            >
                <summary
                    ref={trigger}
                    data-platform-selected={platformSelected || undefined}
                    className="theme-input dashboard-type-trigger flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 text-sm [&::-webkit-details-marker]:hidden"
                >
                    <span className="sr-only">Content type: </span>
                    <span className="hidden md:inline-flex"><TypeLogo type={value} /></span>
                    <span className="hidden md:inline">{typeLabel(value)}</span>
                    <span className="md:hidden">{platformSelected ? typeLabel(value) : "Platforms"}</span>
                    <ChevronDown aria-hidden="true" className="size-3 shrink-0 group-open:rotate-180 md:ml-1 md:size-4" />
                </summary>
                {open && (
                    <div role="group" aria-label="Content types" className="theme-surface absolute right-0 z-20 mt-1 w-44 rounded-lg border border-border p-1 shadow-lg md:right-auto md:left-0">
                        {typeOptions.map((type) => (
                            <button
                                key={type}
                                type="button"
                                aria-pressed={type === value}
                                className={`w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-text-primary hover:bg-hover aria-pressed:bg-hover ${type === "all" || type === "document" ? "hidden md:flex" : "flex"}`}
                                onClick={() => {
                                    onChange(type);
                                    closeAndFocus();
                                }}
                            >
                                <TypeLogo type={type} />
                                <span>{typeLabel(type)}</span>
                                {type === value && <Check aria-hidden="true" className="ml-auto size-4" />}
                            </button>
                        ))}
                    </div>
                )}
            </details>
        </div>
    );
}
