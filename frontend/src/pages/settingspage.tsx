import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDashboardStore, type ThemeMode } from "../store";
import { CancelIcon } from "@/components/svg/cancelicon";
import { authClient } from "../authClient";

type SettingsTab = "dashboard" | "theme" | "account";

export type ThemeSyncStatus = "loading" | "ready" | "saving" | "load-error" | "save-error";

type ThemeSettingsProps = {
    themeStatus: ThemeSyncStatus;
    onThemeChange: (theme: ThemeMode) => Promise<void>;
};

type DashboardSettingsProps = {
    showContentTypeFilter: boolean;
    filterSaving: boolean;
    filterSaveFailed: boolean;
    onFilterVisibilityChange: (visible: boolean) => Promise<void>;
};

type SettingsPageProps = ThemeSettingsProps & DashboardSettingsProps;

type TabDefinition = {
    id: SettingsTab;
    label: string;
    description: string;
};

const tabs: TabDefinition[] = [
    { id: "theme", label: "Theme", description: "Make the space feel like yours" },
    { id: "dashboard", label: "Dashboard", description: "Choose which controls appear above your cards" },
    { id: "account", label: "Account", description: "Profile and security" },
];

function SettingsIcon({ tab }: { tab: SettingsTab }) {
    const paths: Record<SettingsTab, string> = {
        dashboard: "M3 4h18M6 10h12M10 16h4",
        theme: "M12 3a9 9 0 1 0 9 9M12 3v9h9",
        account: "M20 21a8 8 0 0 0-16 0M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    };

    return (
        <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d={paths[tab]} />
        </svg>
    );
}

function Toggle({ label, checked, disabled, onClick }: { label: string; checked: boolean; disabled: boolean; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            aria-pressed={checked}
            disabled={disabled}
            className={`flex h-6 w-11 items-center rounded-full p-1 transition-colors disabled:opacity-60 ${checked ? "bg-black" : "bg-border-strong"}`}
        >
            <span className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-5" : "translate-x-0"}`} />
        </button>
    );
}

function OptionRow({ label, description, children }: { label: string; description: string; children: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-6 border-b border-border py-5 last:border-b-0">
            <div>
                <p className="font-medium text-text-primary">{label}</p>
                <p className="mt-1 text-sm text-text-secondary">{description}</p>
            </div>
            {children}
        </div>
    );
}

function ThemeSettings({ themeStatus, onThemeChange }: ThemeSettingsProps) {
    const theme = useDashboardStore((state) => state.theme);
    const busy = themeStatus === "loading" || themeStatus === "saving";
    const message = {
        loading: "Loading your account theme…",
        ready: "",
        saving: "Syncing your theme…",
        "load-error": "Couldn’t load your account theme. Using this browser’s theme.",
        "save-error": "Theme saved in this browser. Account sync failed.",
    }[themeStatus];

    return (
        <SettingsSection title="Theme" description="Shape the way your second brain looks and feels.">
            <OptionRow label="Interface theme" description="Switch between a light or dark workspace.">
                <select
                    className="theme-input rounded-md px-3 py-2 text-sm"
                    value={theme}
                    onChange={(event) => void onThemeChange(event.target.value as ThemeMode)}
                    disabled={busy}
                    aria-label="Interface theme"
                >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                </select>
            </OptionRow>
            <OptionRow label="Dark mode" description="Quickly toggle dark mode on or off.">
                <Toggle label="Dark mode" checked={theme === "dark"} disabled={busy} onClick={() => void onThemeChange(theme === "dark" ? "light" : "dark")} />
            </OptionRow>
            <p role="status" className={message ? "mt-3 text-sm text-text-secondary" : "sr-only"}>{message}</p>
            {themeStatus === "save-error" && (
                <button type="button" onClick={() => void onThemeChange(theme)} className="mt-2 rounded-md border border-border px-3 py-2 text-sm">
                    Retry sync
                </button>
            )}
        </SettingsSection>
    );
}

function DashboardSettings({
    loading,
    showContentTypeFilter,
    filterSaving,
    filterSaveFailed,
    onFilterVisibilityChange,
}: DashboardSettingsProps & { loading: boolean }) {
    return (
        <SettingsSection title="Dashboard" description="Choose which controls appear above your cards.">
            <OptionRow label="Content type filter" description="Show the dropdown for Documents, YouTube, and other content types.">
                <Toggle
                    label="Content type filter"
                    checked={showContentTypeFilter}
                    disabled={loading || filterSaving}
                    onClick={() => void onFilterVisibilityChange(!showContentTypeFilter)}
                />
            </OptionRow>
            {filterSaving && <p className="mt-2 text-sm text-text-secondary" role="status">Saving preference…</p>}
            {filterSaveFailed && <p className="mt-2 text-sm theme-alert-error" role="alert">Couldn’t save your preference. Please try again.</p>}
        </SettingsSection>
    );
}

function AccountSettings() {
    const { data: session } = authClient.useSession();
    const user = session?.user;
    const navigate = useNavigate();

    const [username, setUsername] = useState(user?.username ?? "");
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [signingOut, setSigningOut] = useState(false);
    const [signOutError, setSignOutError] = useState("");

    useEffect(() => {
        setUsername(user?.username ?? "");
    }, [user?.username]);

    async function saveUsername() {
        const trimmed = username.trim();
        if (!trimmed) {
            setError("Enter a username.");
            return;
        }
        if (trimmed === user?.username) {
            setEditing(false);
            setUsername(user.username);
            setError("");
            return;
        }
        setSaving(true);
        setError("");
        try {
            const { error: updateError } = await authClient.updateUser({ username: trimmed });
            if (updateError) {
                setError(updateError.message || "Failed to update username.");
                return;
            }
            setEditing(false);
        } catch {
            setError("Failed to update username.");
        } finally {
            setSaving(false);
        }
    }

    async function signOut() {
        setSigningOut(true);
        setSignOutError("");
        try {
            const { error: authError } = await authClient.signOut();
            if (authError) {
                setSignOutError(authError.message || "Failed to sign out. Please try again.");
                return;
            }
            const { isSetting, toggleSettings } = useDashboardStore.getState();
            if (isSetting) toggleSettings();
            navigate("/signin", { replace: true });
        } catch {
            setSignOutError("Failed to sign out. Please try again.");
        } finally {
            setSigningOut(false);
        }
    }

    return (
        <SettingsSection title="Account" description="Manage the details that keep your workspace yours.">
            <div className="border-b border-border py-5">
                <label htmlFor="settings-username" className="text-sm font-medium">Username</label>
                <div className="mt-2 flex items-center gap-2">
                    <input
                        id="settings-username"
                        className="theme-input block w-full min-w-0 rounded-md px-3 py-2 disabled:opacity-60"
                        value={username}
                        disabled={!editing || saving}
                        onChange={(event) => setUsername(event.target.value)}
                        placeholder="Your username"
                    />
                    {editing ? (
                        <>
                            <button
                                type="button"
                                onClick={saveUsername}
                                disabled={saving}
                                className="theme-button-primary shrink-0 rounded-md px-3 py-2 text-sm disabled:opacity-60"
                            >
                                {saving ? "Saving…" : "Save"}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setEditing(false);
                                    setUsername(user?.username ?? "");
                                    setError("");
                                }}
                                disabled={saving}
                                className="shrink-0 rounded-md border border-border px-3 py-2 text-sm disabled:opacity-60"
                            >
                                Cancel
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setEditing(true)}
                            className="shrink-0 rounded-md border border-border px-3 py-2 text-sm"
                        >
                            Change
                        </button>
                    )}
                </div>
                {error && <p role="alert" className="mt-2 text-xs theme-alert-error">{error}</p>}
            </div>
            <OptionRow label="Sign out" description="End your session on this device.">
                <button
                    type="button"
                    onClick={signOut}
                    disabled={signingOut || saving}
                    className="theme-alert-error rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-red-50 disabled:opacity-60"
                >
                    {signingOut ? "Signing out…" : "Sign out"}
                </button>
            </OptionRow>
            {signOutError && <p role="alert" className="mt-2 text-xs theme-alert-error">{signOutError}</p>}
        </SettingsSection>
    );
}

function SettingsSection({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
    return (
        <div className="max-w-2xl">
            {/* <p className="font-mono text-xs uppercase tracking-[0.18em] text-text-muted">{eyebrow}</p> */}
            <h2 className="mt-2 font-heading text-3xl text-text-primary">{title}</h2>
            <p className="mt-2 max-w-lg text-text-secondary">{description}</p>
            <div className="mt-8">{children}</div>
        </div>
    );
}

export function SettingsPage({ themeStatus, onThemeChange, ...dashboardSettings }: SettingsPageProps) {
    const [activeTab, setActiveTab] = useState<SettingsTab>("theme");
    const closeSettings = useDashboardStore((state) => state.toggleSettings);
    // const activeTabDetails = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];

    return (
        <section className="fixed inset-0 z-9999 flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-6" aria-label="Settings">
            <div className="relative flex h-[min(760px,calc(100vh-1.5rem))] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl sm:h-[min(760px,calc(100vh-3rem))] md:flex-row">
                <aside className="flex w-full shrink-0 flex-col border-b border-border bg-surface-muted md:w-60 md:border-b-0 md:border-r" aria-label="Settings categories">
                    <div className="flex items-center justify-between border-b border-border px-5 py-4 md:block">
                        <div>
                            {/* <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">Workspace</p> */}
                            <h1 className="mt-1 font-heading text-2xl">Settings</h1>
                        </div>
                        <button type="button" onClick={closeSettings} className="rounded-md p-2 text-text-secondary hover:bg-hover hover:text-text-primary md:hidden" aria-label="Close settings">&times;</button>
                    </div>
                    <nav className="flex min-h-0 gap-2.5 overflow-x-auto p-3 md:flex-1 md:flex-col md:overflow-y-auto" aria-label="Settings navigation">
                        {tabs.map((tab) => (
                            <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`flex min-w-max items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors md:min-w-0 ${activeTab === tab.id ? "bg-surface text-text-primary shadow-sm" : "text-text-secondary hover:bg-hover hover:text-text-primary"}`} aria-current={activeTab === tab.id ? "page" : undefined}>
                                <SettingsIcon tab={tab.id} />
                                <span className="text-base font-medium">{tab.label}</span>
                            </button>
                        ))}
                    </nav>
                    {/* <div className="hidden border-t border-border p-4 md:block"><p className="text-xs leading-5 text-text-muted">{tabs.length} areas to tune your workspace.</p></div> */}
                </aside>
                <button
                    type="button"
                    onClick={closeSettings}
                    className="absolute top-4 right-4 z-10 hidden rounded-md p-1.5 text-xl leading-none text-text-secondary hover:bg-hover hover:text-text-primary md:flex"
                    aria-label="Close settings"
                >
                    <CancelIcon/>
                </button>
                <main className="min-h-0 flex-1 overflow-y-auto bg-surface px-5 py-6 sm:px-8 sm:py-8 md:px-12 md:py-10 ">
                    {activeTab === "theme" && <ThemeSettings themeStatus={themeStatus} onThemeChange={onThemeChange} />}
                    {activeTab === "dashboard" && <DashboardSettings loading={themeStatus === "loading"} {...dashboardSettings} />}
                    {activeTab === "account" && <AccountSettings />}
                </main>
            </div>
        </section>
    );
}
