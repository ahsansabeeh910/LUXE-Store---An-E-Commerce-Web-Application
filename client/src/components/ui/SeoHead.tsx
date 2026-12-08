import { useEffect } from 'react';

interface SeoHeadProps {
  title: string;
  description?: string;
  structuredData?: Record<string, unknown>;
}

export function SeoHead({ title, description, structuredData }: SeoHeadProps) {
  useEffect(() => {
    document.title = `${title} — LUXE Store`;
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);
    }

    const scriptId = 'luxe-json-ld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    if (structuredData) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }

    return () => {
      const el = document.getElementById(scriptId);
      if (el) el.remove();
    };
  }, [title, description, structuredData]);

  return null;
}
