"use client";

// Runs during HTML parsing on the first load. The client renders it as inert text/plain,
// which avoids React's dev warning about <script> tags; the type mismatch is expected.
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
