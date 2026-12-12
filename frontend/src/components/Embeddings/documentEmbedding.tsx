import { useEffect, useState } from 'react';
import type { EmbeddingProps } from '../../config';

type LinkPreview = {
  url: string;
  title?: string;
  image?: string;
};

function getWebUrl(value: string, base?: string): URL | null {
  try {
    const url = new URL(value, base);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

async function fetchLinkPreview(url: string, signal: AbortSignal): Promise<LinkPreview | null> {
  try {
    const response = await fetch(url, { signal });
    if (!response.ok || !response.headers.get('content-type')?.includes('html')) return null;

    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const title = doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim()
      || doc.querySelector('title')?.textContent?.trim();
    const image = doc.querySelector('meta[property="og:image"]')?.getAttribute('content');

    return {
      url,
      title,
      image: image ? getWebUrl(image, response.url || url)?.href : undefined,
    };
  } catch {
    return null;
  }
}

export const DocumentEmbedding = ({ url, description, title }: EmbeddingProps & { title?: string }) => {
  const [preview, setPreview] = useState<LinkPreview | null>(null);
  const webUrl = getWebUrl(url);
  const href = webUrl?.href;
  const isPdf = webUrl?.pathname.toLowerCase().endsWith('.pdf');

  useEffect(() => {
    if (!href || isPdf) return;
    const controller = new AbortController();
    void fetchLinkPreview(href, controller.signal).then((result) => {
      if (!controller.signal.aborted) setPreview(result);
    });
    return () => controller.abort();
  }, [href, isPdf]);

  if (!webUrl) {
    return <p className="p-3 text-sm text-text-secondary">No valid document link.</p>;
  }

  const metadata = preview?.url === href ? preview : null;
  const label = title?.trim() || metadata?.title || webUrl.hostname;

  return (
    <a
      href={webUrl.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={'Open ' + label + ' in a new tab'}
      className="theme-surface mx-auto flex h-51.75 w-60 max-w-full flex-col overflow-hidden rounded-lg border border-border text-left shadow-sm transition-colors hover:border-border-strong focus-visible:outline-2"
    >
      {metadata?.image && (
        <img
          key={metadata.image}
          src={metadata.image}
          alt=""
          className="h-20 w-full shrink-0 object-cover"
          onError={(event) => { event.currentTarget.hidden = true; }}
        />
      )}
      <p className="truncate px-3 pt-3 pb-1.5 text-xs text-text-muted">{webUrl.hostname}</p>
      <p className="line-clamp-2 px-3 text-sm font-medium text-text-primary">{label}</p>
      {description?.trim() && (
        <p className="scrollbar-hidden min-h-0 flex-1 overflow-y-auto px-3 py-2 text-xs leading-5 whitespace-pre-wrap text-text-secondary">
          {description}
        </p>
      )}
      <span className="mt-auto shrink-0 px-3 py-2 text-xs text-text-muted">
        {isPdf ? 'Open PDF' : 'Open link'}
      </span>
    </a>
  );
};
