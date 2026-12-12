import { useEffect, useState, type PointerEvent } from "react";
import BrainIcon from "../components/svg/brainicon";
// @ts-ignore
import { Book, Bulb, folder, Grid, SearchIcon, UserIcon } from "@svg/gridIcons";
import { GearIcon } from "./svg/gearIcon";
import { CATEGORY_OPTIONS, MOBILE_BREAKPOINT, MIN_SIDEBAR_WIDTH, MAX_SIDEBAR_WIDTH, DEFAULT_SIDEBAR_WIDTH, MOBILE_EXPANDED_WIDTH } from "../config";
import { useDashboardStore } from "@/store";

export type SidebarFieldsProps = {
    link: () => React.JSX.Element;
    text: string;
};

const spaceIcons = {
    Research: SearchIcon,
    Inspirations: Bulb,
    Personal: UserIcon,
    Projects: folder,
    "Reading List": Book,
} satisfies Record<(typeof CATEGORY_OPTIONS)[number], SidebarFieldsProps["link"]>;

const sidebarFieldsData: SidebarFieldsProps[] = [
    { link: Grid, text: "All" },
    ...CATEGORY_OPTIONS.map((text) => ({ link: spaceIcons[text], text })),
];

const SidebarFields = ({
    link,
    text,
    collapsed,
    active,
    onClick,
}: SidebarFieldsProps & { collapsed: boolean; active: boolean; onClick: () => void }) => {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`flex cursor-pointer items-center rounded-md text-left font-body text-base font-medium transition-colors duration-200
             ${collapsed ? "size-10 justify-center pointer-coarse:size-11" : "w-full gap-4 px-3 py-2"}
             ${active
                ? "bg-surface text-text-primary font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.08)]"
                : "text-text-sidebar hover:bg-hover hover:text-text-primary"}`}
            title={text}
            aria-label={text}
            aria-current={active ? "true" : undefined}
        >
            <span className={`flex shrink-0 items-center justify-center transition-transform duration-300 ease-out ${collapsed ? "scale-125" : ""}`}>
                {link()}
            </span>
            {!collapsed && <span className="max-w-40 overflow-hidden whitespace-nowrap">{text}</span>}
        </button>
    );
};


const MIN_EXPANDED_SIDEBAR_WIDTH = 240;

export default function SidebarComponent() {
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
    const [collapsed, setCollapsed] = useState(isMobile);
    const [desktopWidth, setDesktopWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
    const [resizing, setResizing] = useState(false);
    const openSettings = useDashboardStore((state) => state.toggleSettings);
    const selectedCategory = useDashboardStore((state) => state.selectedCategory);
    const setSelectedCategory = useDashboardStore((state) => state.setSelectedCategory);
    const expandedWidth = isMobile ? MOBILE_EXPANDED_WIDTH : desktopWidth;

    useEffect(() => {
        const breakpoint = window.matchMedia(`(width < ${MOBILE_BREAKPOINT}px)`);

        function handleBreakpointChange(event: MediaQueryListEvent) {
            setIsMobile(event.matches);
            setCollapsed(event.matches);
        }

        breakpoint.addEventListener("change", handleBreakpointChange);
        return () => breakpoint.removeEventListener("change", handleBreakpointChange);
    }, []);

    function handleResize(event: PointerEvent<HTMLDivElement>) {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        setDesktopWidth(Math.max(MIN_EXPANDED_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, event.clientX)));
    }

    return (
        <aside
            aria-label="Dashboard sidebar"
            data-resizing={resizing || undefined}
            className="dashboard-sidebar sticky top-0 z-99 flex h-dvh shrink-0 self-start border-r border-border text-text-primary"
            style={{ width: collapsed ? MIN_SIDEBAR_WIDTH : expandedWidth }}
        >
            <div
                className={`flex min-w-0 flex-1 flex-col gap-7 overflow-x-hidden overflow-y-auto py-5 pb-1 ${collapsed ? "items-center px-2" : "items-stretch px-4"}`}
            >
                <div className={`flex w-full items-center ${collapsed ? "flex-col gap-4" : "flex-row-reverse justify-between gap-2"}`}>

                    <button
                        type="button"
                        onClick={() => setCollapsed((previous) => !previous)}
                        aria-expanded={!collapsed}
                        className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-hover"
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        title={collapsed ? "Expand" : "Collapse"}
                    >
                        {/* collapse icon */}

                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"
                        viewBox="0 0 24 24" fill="none" 
                        className="hover:stroke-text-primary stroke-gray-600"
                        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="3" width="16" height="18" rx="2"/>
                            <line x1="9" y1="3" x2="9" y2="21"/>
                        </svg>
                    </button>

                    <div className={`flex min-w-0 items-center overflow-hidden ${collapsed ? "justify-center" : "gap-2.5"}`}>
                        <BrainIcon size="small" />
                        {!collapsed && (
                            <span className="font-heading text-lg leading-tight whitespace-nowrap uppercase">
                                <b>Your Brain</b>
                            </span>
                        )}
                    </div>
                </div>

                {!collapsed && (
                    <p className="uppercase text-text-muted w-full text-start font-heading text-xs tracking-widest pt-2">
                        Spaces
                    </p>
                )}

                <div
                    className={`grid w-full grid-cols-1 gap-1.5 ${collapsed ? "place-items-center" : "pl-1"}`}
                >
                    {sidebarFieldsData.map((field) => (
                        <SidebarFields
                            key={field.text}
                            link={field.link}
                            text={field.text}
                            collapsed={collapsed}
                            active={selectedCategory === field.text}
                            onClick={() => setSelectedCategory(field.text)}
                        />
                    ))}
                </div>

                <button
                    type="button"
                    aria-label="Settings"
                    onClick={openSettings}
                    className={`flex w-full cursor-pointer items-center gap-4 border-t border-border mt-auto p-2 text-left font-body text-base font-medium text-text-sidebar transition-colors duration-200 hover:text-text-primary ${collapsed ? "overflow-hidden justify-center " : ""}`}
                >
                    <span className={`flex items-center justify-center transition-transform duration-300 ease-out ${collapsed ? "scale-125" : ""}`}>
                        <GearIcon />
                    </span>
                    {!collapsed && <span>Settings</span>}
                </button>
            </div>
            {!collapsed && !isMobile && (
                <div
                    role="separator"
                    aria-label="Resize sidebar"
                    aria-orientation="vertical"
                    className="absolute inset-y-0 right-0 w-1.5 cursor-col-resize touch-none"
                    onPointerDown={(event) => {
                        if (event.button !== 0) return;
                        event.currentTarget.setPointerCapture(event.pointerId);
                        setResizing(true);
                    }}
                    onPointerMove={handleResize}
                    onLostPointerCapture={() => setResizing(false)}
                    title="Resize sidebar"
                />
            )}
        </aside>
    );
}
