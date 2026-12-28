// Links people paste: work samples and delivered work.
// Only full https links, so nothing can run code when someone opens it.
export function cleanLink(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" || !url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

// "www.behance.net/gallery/123" becomes "behance.net", so people can see where a link goes before tapping it
export const linkHost = (link: string) => new URL(link).hostname.replace(/^www\./, "");
