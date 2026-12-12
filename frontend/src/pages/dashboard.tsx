import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { BookOpen, Plus, Search, SearchX } from "lucide-react";
import ButtonElement from "../components/button";
import { PlusIcon } from "../components/svg/plusicon";
import { ShareIcon } from "../components/svg/shareicon";
import { CardComponent } from "../components/card";
import "../App.css";
import SidebarComponent from "../components/sidebarcomponent";
import { CreateContentModel, type EditableContentItem } from "../components/createContentModel";
import { useDashboardStore, type ThemeMode } from "../store";
import { CONTENT, CONTENT_TYPE_OPTIONS, SETTINGS, type CardProps } from "../config";
import api from "../api";
import { authClient } from "../authClient";
import { CustomAlert } from "../components/customAlert";
import { SettingsPage, type ThemeSyncStatus } from "./settingspage";
import { ContentTypeFilter } from "../components/contentTypeFilter";
import { MobileDashboardHeader, MobileDashboardSpaces } from "../components/mobileDashboardNavigation";

interface ContentItem {
  _id: string;
  type: CardProps["type"];
  title: string;
  link: string;
  description?: string;
  tags?: string[];
}
interface ShareResponse {
  link?: string;
  message: string;
}
type AccountSettingsResponse = {
  theme: ThemeMode;
  hasSavedTheme: boolean;
  showContentTypeFilter: boolean;
};

const SETTINGS_REQUEST_TIMEOUT = 10_000;
const SPACE_DESCRIPTIONS: Record<string, string> = {
  All: "Browse the links, videos, and documents you’ve saved.",
  Research: "Keep sources and references for the topics you’re exploring.",
  Inspirations: "Collect ideas and references you want to come back to.",
  Personal: "Keep links and notes for your own interests.",
  Projects: "Save the references and resources you use for projects.",
  "Reading List": "Articles, papers, and links you want to get to later.",
};

export default function Dashboard() {
  const { data: session } = authClient.useSession();
  const accountId = session?.user.id;

  return accountId ? <DashboardContent key={accountId} /> : null;
}

function DashboardContent() {
  const [modelOpen, setModelOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EditableContentItem | null>(null);
  const [content, setContent] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [contentLoadFailed, setContentLoadFailed] = useState(false);
  const [alertMessage, setAlertMessage] = useState<ShareResponse>({ message: "" });
  const [showAlert, setShowAlert] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [contentType, setContentType] = useState<ContentItem["type"] | "all">("all");
  const [showContentTypeFilter, setShowContentTypeFilter] = useState(true);
  const [filterSaveStatus, setFilterSaveStatus] = useState<"idle" | "saving" | "error">("idle");
  const { refreshKey, isSetting, selectedCategory, setSelectedCategory } = useDashboardStore();
  const hasResultFilter = Boolean(searchQuery.trim()) || contentType !== "all";
  const hasFilters = hasResultFilter || selectedCategory !== "All";
  const [themeStatus, setThemeStatus] = useState<ThemeSyncStatus>("loading");
  const settingsRequests = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    settingsRequests.current = controller;

    async function loadSettings() {
      try {
        const { data } = await api.get<AccountSettingsResponse>(SETTINGS, {
          signal: controller.signal,
          timeout: SETTINGS_REQUEST_TIMEOUT,
        });
        if (controller.signal.aborted) return;
        setShowContentTypeFilter(data.showContentTypeFilter ?? true);
        if (data.hasSavedTheme) useDashboardStore.getState().setTheme(data.theme);
        setThemeStatus("ready");
      } catch {
        if (!controller.signal.aborted) setThemeStatus("load-error");
      }
    }

    void loadSettings();
    return () => {
      controller.abort();
      settingsRequests.current = null;
    };
  }, []);

  async function saveTheme(theme: ThemeMode) {
    const controller = settingsRequests.current;
    if (!controller || themeStatus === "saving" || themeStatus === "loading") return;

    useDashboardStore.getState().setTheme(theme);
    setThemeStatus("saving");
    try {
      await api.patch(SETTINGS, { theme }, {
        signal: controller.signal,
        timeout: SETTINGS_REQUEST_TIMEOUT,
      });
      if (!controller.signal.aborted) setThemeStatus("ready");
    } catch {
      if (!controller.signal.aborted) setThemeStatus("save-error");
    }
  }

  async function saveFilterVisibility(visible: boolean) {
    const controller = settingsRequests.current;
    if (!controller || themeStatus === "loading" || filterSaveStatus === "saving") return;

    setFilterSaveStatus("saving");
    try {
      await api.patch(SETTINGS, { showContentTypeFilter: visible }, {
        signal: controller.signal,
        timeout: SETTINGS_REQUEST_TIMEOUT,
      });
      if (controller.signal.aborted) return;
      setShowContentTypeFilter(visible);
      if (!visible) setContentType("all");
      setFilterSaveStatus("idle");
    } catch {
      if (!controller.signal.aborted) setFilterSaveStatus("error");
    }
  }

  const filteredContent = useMemo(() => {
    const query = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
    const category = selectedCategory.toLowerCase();

    return content.filter((item) => {
      if (contentType !== "all" && item.type !== contentType) return false;
      const tags = (item.tags ?? []).map((tag) => tag.trim().toLowerCase());
      if (category !== "all" && !tags.includes(category)) return false;

      if (query.length === 0) return true;
      const haystack = [item.title, item.description, item.link, item.type, CONTENT_TYPE_OPTIONS[item.type], ...tags]
        .join(" ")
        .toLowerCase();
      return query.every((term) => haystack.includes(term));
    });
  }, [content, searchQuery, selectedCategory, contentType]);

  function clearFilters() {
    setSearchQuery("");
    setContentType("all");
    setSelectedCategory("All");
  }

  function openAddContent() {
    setEditingItem(null);
    setModelOpen(true);
  }

  const fetchContent = useCallback(async () => {
    try {
      setLoading(true);
      setContentLoadFailed(false);
      const response = await api.get<ContentItem[] | { content: ContentItem[] }>(CONTENT);

      if (response.status === 200) {
        const contentData = Array.isArray(response.data)
          ? response.data
          : response.data.content || [];
        setContent(contentData);
      }
    } catch (error) {
      console.error("Error fetching content:", error);
      setContent([]);
      setContentLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const shareContent = useCallback(async () => {
    const FrontendURL = import.meta.env.VITE_FRONTEND_URL || "http://localhost:5173";
    
    try {
      const response = await api.post<{ link: string }>("/app/v1/brain/share", { share: true });

      const link = response.data.link;
      const brainURL = `${FrontendURL}/brain/${link}`;
      
      setShowAlert(true);
      setAlertMessage({ message: `Share link created
      ` , link: brainURL });
    } catch (error) {
      console.error("Error sharing content:", error);
      setShowAlert(true);
      setAlertMessage({ message: "Failed to create share link. Please try again." });
    }
  }, []);

  useEffect(() => {
    fetchContent();
  }, [fetchContent, refreshKey]);

  return (
    <>
                {/* settings popup */}
      <div>
        {isSetting && (
          <SettingsPage
            themeStatus={themeStatus}
            onThemeChange={saveTheme}
            showContentTypeFilter={showContentTypeFilter}
            filterSaving={filterSaveStatus === "saving"}
            filterSaveFailed={filterSaveStatus === "error"}
            onFilterVisibilityChange={saveFilterVisibility}
          />
        )}
      </div>
      {/* alert */}
        <CustomAlert message={alertMessage.message}
            link={alertMessage.link}
          isError={!alertMessage.message.includes("created")}
                    isVisible={showAlert}
                    onClose={() => setShowAlert(false)}
                />
        {/* create content model */}
        <div className="h-auto w-auto">
            <CreateContentModel
                open={modelOpen}
                editItem={editingItem}
                onClose={() => {
                  setModelOpen(false);
                  setEditingItem(null);
                }}
            />
        </div>

        <div className="flex min-h-dvh">
          <SidebarComponent />

          {/* buttons & cards */}
          <main className="theme-page dashboard-page min-w-0 flex-1 px-5 pb-24 sm:px-8 md:pb-10">

              <div className="mx-auto w-full max-w-270">
                  <MobileDashboardHeader onShare={shareContent} />

                  <div className="flex flex-wrap items-center gap-2 pt-4 pb-3.5 sm:gap-3 md:py-4">
                      <label className="theme-input dashboard-search flex min-w-0 flex-1 basis-24 items-center gap-2 rounded-xl px-3.5 py-3 md:rounded-lg md:px-3 md:py-2">
                          <Search aria-hidden="true" className="size-4 shrink-0 text-text-muted md:size-5" />
                          <input
                              type="search"
                              value={searchQuery}
                              onChange={(event) => setSearchQuery(event.target.value)}
                              placeholder="Search your content..."
                              aria-label="Search saved content"
                              className="w-full min-w-0 bg-transparent text-base text-text-primary outline-none placeholder:text-text-muted md:text-sm"
                          />
                      </label>
                      <div className="hidden max-w-full shrink-0 flex-wrap items-center gap-2 md:flex">
                          <ButtonElement
                              variant="secondary"
                              size="sm"
                              className="action-press dashboard-action border border-border"
                              ariaLabel="Add content"
                              text="Add"
                              onClickfn={openAddContent}
                              startIcon={<PlusIcon />}
                          />
                          <ButtonElement
                              variant="secondary"
                              size="sm"
                              className="action-press dashboard-action border border-border"
                              ariaLabel="Share link"
                              text="Share"
                              onClickfn={shareContent}
                              startIcon={<ShareIcon />}
                          />
                      </div>
                  </div>

                  <MobileDashboardSpaces />

                  <header className="mt-8">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 md:gap-x-3">
                          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
                              {selectedCategory === "All" ? "All content" : selectedCategory}
                          </h1>
                          <p className="rounded-full bg-surface-muted px-2.5 py-1 text-xs text-text-secondary" role="status">
                              {loading ? "Loading cards…" : contentLoadFailed ? "Cards unavailable" : filteredContent.length + (filteredContent.length === 1 ? " card" : " cards")}
                          </p>
                      </div>
                      <p className="mt-1 text-sm text-text-secondary md:mt-2">
                          {selectedCategory === "Reading List" ? (
                              <>
                                  <span className="md:hidden">Articles, papers and links to read later.</span>
                                  <span className="hidden md:inline">{SPACE_DESCRIPTIONS[selectedCategory]}</span>
                              </>
                          ) : SPACE_DESCRIPTIONS[selectedCategory]}
                      </p>
                  </header>

                  {showContentTypeFilter && (
                      <div className="mt-5 flex flex-wrap items-center gap-2">
                          <ContentTypeFilter value={contentType} onChange={setContentType} />
                          {hasFilters && (
                              <button
                                  type="button"
                                  onClick={clearFilters}
                                  className={`rounded-lg px-2 py-2 text-sm text-text-secondary hover:bg-hover ${hasResultFilter ? "" : "hidden md:block"}`}
                              >
                                  Clear filters
                              </button>
                          )}
                      </div>
                  )}

                  <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-6">
                        {loading ? (
                            <div className="col-span-full py-12 text-center text-sm text-text-secondary">Fetching your saved links…</div>
                        ) : contentLoadFailed ? (
                            <div className="col-span-full rounded-2xl border border-border bg-surface px-4 py-12 text-center">
                                <p role="alert" className="mb-4 text-sm text-text-secondary">Couldn’t load your cards.</p>
                                <ButtonElement variant="primary" size="default" className="dashboard-primary-action mx-auto px-4 text-sm" text="Try again" onClickfn={fetchContent} />
                            </div>
                        ) : filteredContent.length > 0 ? (
                            filteredContent.map((item) => (
                                <CardComponent
                                    key={item._id}
                                    type={item.type}
                                    heading={item.title}
                                    tags={item.tags || []}
                                    url={item.link}
                                    description={item.description}
                                    onEdit={() => {
                                      setEditingItem({
                                        _id: item._id,
                                        title: item.title,
                                        link: item.link,
                                        type: item.type,
                                        description: item.description,
                                        tags: item.tags,
                                      });
                                      setModelOpen(true);
                                    }}
                                    onDeleted={() => {
                                      setContent((currentContent) =>
                                        currentContent.filter(
                                          (contentItem) => contentItem._id !== item._id
                                        )
                                      );
                                    }}
                                />
                            ))
                        ) : (
                            <section aria-labelledby="dashboard-empty-title" className="dashboard-empty col-span-full flex min-h-90 flex-col items-center rounded-3xl border border-border bg-surface px-5 pt-11 pb-9 text-center md:min-h-72 md:justify-center md:rounded-2xl md:py-10">
                                <div className="dashboard-empty-icon mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface-muted text-text-secondary md:size-12">
                                    {hasResultFilter ? <SearchX aria-hidden="true" className="size-5" /> : <BookOpen aria-hidden="true" className="size-5" />}
                                </div>
                                <h2 id="dashboard-empty-title" className="font-heading text-xl font-semibold">
                                    {hasResultFilter
                                        ? "No cards match your filters."
                                        : selectedCategory === "Reading List"
                                            ? "Nothing saved to read yet"
                                            : "Nothing saved here yet"}
                                </h2>
                                <p className="mt-2 max-w-xs text-sm leading-6 text-text-secondary">
                                    {hasResultFilter
                                        ? "Try a different search or content type."
                                        : selectedCategory === "Reading List" ? (
                                            <>
                                                <span className="md:hidden">Save articles and links here, and come back when you have time to read.</span>
                                                <span className="hidden md:inline">Save a link and come back to it whenever you need it.</span>
                                            </>
                                        ) : "Save a link and come back to it whenever you need it."}
                                </p>
                                {!hasResultFilter && (
                                    <ButtonElement
                                        variant="primary"
                                        size="default"
                                        className="action-press dashboard-primary-action mt-5 min-h-12 items-center px-4 text-sm max-md:w-full max-md:max-w-xs max-md:rounded-xl md:min-h-0"
                                        text="Add your first link"
                                        onClickfn={openAddContent}
                                    />
                                )}
                            </section>
                        )}
                  </div>
              </div>

              <button
                  type="button"
                  onClick={openAddContent}
                  className="action-press dashboard-primary-action fixed right-5 bottom-[calc(1.75rem+env(safe-area-inset-bottom))] z-10 flex min-h-14 items-center gap-2.5 rounded-2xl px-6 text-sm font-semibold shadow-lg sm:right-8 md:hidden"
              >
                  <Plus aria-hidden="true" className="size-4" />
                  New
              </button>
          </main>
          
        </div>
      </>
    )
}
