import { useEffect, useState } from 'react';
import api from '../../api';
import { authClient } from '../../authClient';
import type { EmbeddingProps } from '../../config';
import { resolveContentType } from '../../contentUtils';

type LinkedInPreview = {
  title: string;
  author: string;
  embedUrl: string | null;
  originalUrl: string;
};

export const LinkedInEmbedding = ({ url, title }: EmbeddingProps & { title?: string }) => {
  const { data: session } = authClient.useSession();
  const signedIn = Boolean(session?.user);
  const href = resolveContentType(url) === 'linkedIn' ? new URL(url).href : null;
  const [preview, setPreview] = useState<LinkedInPreview | null>(null);
  const [showIframe, setShowIframe] = useState(false);

  useEffect(() => {
    if (!href || !signedIn) return;
    const controller = new AbortController();
    void api.get<LinkedInPreview>('/api/linkedinpreview', { params: { url: href }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setPreview(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPreview(null);
      });
    return () => controller.abort();
  }, [href, signedIn]);

  if (!href) return <p className="p-3 text-sm text-text-secondary">No valid LinkedIn link.</p>;

  const metadata = signedIn ? preview : null;
  const postId = href.match(/(?:activity-|urn:li:activity:|urn:li:share:)(\d+)/)?.[1];
  const embedUrl = metadata?.embedUrl ?? (postId ? `https://www.linkedin.com/embed/feed/update/urn:li:activity:${postId}` : null);

  return (
    <div className="theme-surface mx-auto flex h-51.75 w-60 flex-col overflow-hidden rounded-lg border border-border p-4 shadow-sm">
      {!showIframe && (
        <div>
          <p className="mb-2 truncate text-sm text-text-muted">{metadata?.author ?? "LinkedIn"}</p>
          {metadata?.title && metadata.title !== title && (
            <p className="mb-2 truncate text-sm font-semibold text-text-primary">{metadata.title}</p>
          )}
        </div>
      )}
      <div className="mb-2 flex flex-wrap gap-1">
        <a href={metadata?.originalUrl ?? href} target="_blank" rel="noopener noreferrer" className="theme-muted-surface rounded px-2 py-1 text-xs font-medium hover:bg-hover">
          Open on LinkedIn
        </a>
        {embedUrl && (
          <button
            type="button"
            onClick={() => setShowIframe((visible) => !visible)}
            aria-expanded={showIframe}
            className="theme-muted-surface rounded px-2 py-1 text-xs font-medium text-text-primary hover:bg-hover"
          >
            {showIframe ? "Hide embed" : "Show embed"}
          </button>
        )}
      </div>
      {showIframe && embedUrl && (
        <iframe src={embedUrl} allow="encrypted-media" allowFullScreen title="Embedded LinkedIn post" className="min-h-0 w-full flex-1 rounded" />
      )}
    </div>
  );
};
