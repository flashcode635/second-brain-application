import { useEffect, useRef } from "react";
import { Menu, Settings, X } from "lucide-react";
import brainLogo from "../assets/image.png";
import { DASHBOARD_SPACES } from "../config";
import { useDashboardStore } from "../store";
import { ShareIcon } from "./svg/shareicon";

const headerButtonClass = "grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-surface hover:bg-hover";

export function MobileDashboardHeader({ onShare }: { onShare: () => void }) {
    const menu = useRef<HTMLDialogElement>(null);
    const { selectedCategory, setSelectedCategory, toggleSettings } = useDashboardStore();

    useEffect(() => {
        const desktop = window.matchMedia("(min-width: 48rem)");
        function closeMenuOnDesktop(event: MediaQueryListEvent) {
            if (event.matches) menu.current?.close();
        }

        desktop.addEventListener("change", closeMenuOnDesktop);
        return () => desktop.removeEventListener("change", closeMenuOnDesktop);
    }, []);

    return (
        <div className="flex items-center justify-between gap-3 pt-5 md:hidden">
            <div className="flex min-w-0 items-center gap-3">
                <button
                    type="button"
                    aria-label="Open navigation"
                    aria-haspopup="dialog"
                    className={headerButtonClass}
                    onClick={() => menu.current?.showModal()}
                >
                    <Menu aria-hidden="true" className="size-4" />
                </button>
                <span className="grid size-7 shrink-0 place-items-center rounded-[0.625rem] bg-surface-dark">
                    <img src={brainLogo} alt="" className="size-4 object-contain mix-blend-screen invert" />
                </span>
                <span className="-ml-1 font-heading text-lg font-semibold">Your Brain</span>
            </div>
            <button type="button" aria-label="Share link" className={headerButtonClass} onClick={onShare}>
                <ShareIcon className="size-4" />
            </button>

            <dialog
                ref={menu}
                aria-labelledby="dashboard-mobile-menu-title"
                className="inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[calc(100%-2rem)] border-r border-border bg-page p-4 text-text-primary shadow-xl backdrop:bg-black/40"
            >
                <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 id="dashboard-mobile-menu-title" className="font-heading text-xl font-semibold">Spaces</h2>
                    <button type="button" aria-label="Close navigation" className={headerButtonClass} onClick={() => menu.current?.close()}>
                        <X aria-hidden="true" className="size-5" />
                    </button>
                </div>
                <nav aria-label="Dashboard spaces" className="grid gap-1">
                    {DASHBOARD_SPACES.map((space) => (
                        <button
                            key={space}
                            type="button"
                            aria-current={selectedCategory === space ? "true" : undefined}
                            className="min-h-11 rounded-lg px-3 text-left text-sm hover:bg-hover aria-current:bg-surface-muted aria-current:font-semibold"
                            onClick={() => {
                                setSelectedCategory(space);
                                menu.current?.close();
                            }}
                        >
                            {space}
                        </button>
                    ))}
                </nav>
                <button
                    type="button"
                    className="mt-4 flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-hover"
                    onClick={() => {
                        menu.current?.close();
                        toggleSettings();
                    }}
                >
                    <Settings aria-hidden="true" className="size-4" />
                    Settings
                </button>
            </dialog>
        </div>
    );
}

export function MobileDashboardSpaces() {
    const { selectedCategory, setSelectedCategory } = useDashboardStore();

    return (
        <nav aria-label="Spaces" className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1.5 sm:-mx-8 sm:px-8 md:hidden">
            {DASHBOARD_SPACES.map((space) => (
                <button
                    key={space}
                    type="button"
                    aria-current={selectedCategory === space ? "true" : undefined}
                    className="min-h-10 shrink-0 whitespace-nowrap rounded-full border border-border bg-surface px-3.5 text-sm hover:bg-hover aria-current:border-border-strong aria-current:bg-surface-muted aria-current:font-semibold"
                    onClick={() => setSelectedCategory(space)}
                >
                    {space}
                </button>
            ))}
        </nav>
    );
}
