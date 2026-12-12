import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Layers } from "lucide-react";
import { CONTENT_TYPE_OPTIONS, type CardProps } from "../config";
import { DynamicIcon } from "./svg/logos";

type FilterValue = CardProps["type"] | "all";

const typeOptions = ["all", ...Object.keys(CONTENT_TYPE_OPTIONS)] as FilterValue[];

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
                aria-label={`Content type: ${typeLabel(value)}`}
                className="theme-input flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 text-sm [&::-webkit-details-marker]:hidden"
            >
                <TypeLogo type={value} />
                <span>{typeLabel(value)}</span>
                <ChevronDown aria-hidden="true" className="ml-1 size-4 group-open:rotate-180" />
            </summary>
            {open && (
                <div role="group" aria-label="Content types" className="theme-surface absolute left-0 z-20 mt-1 w-44 rounded-lg border border-border p-1 shadow-lg">
                    {typeOptions.map((type) => (
                        <button
                            key={type}
                            type="button"
                            aria-pressed={type === value}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-text-primary hover:bg-hover aria-pressed:bg-hover"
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
    );
}
