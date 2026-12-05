import type { OptionPreview } from '@/lib/schemas';

export interface PreviewProps {
  props: OptionPreview['props'];
  brandWords?: { siteName?: string; pageNames?: string[] };
  compact: boolean;
}
