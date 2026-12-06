import type { OptionId, OptionPreview } from '@/lib/schemas';

export interface PreviewProps {
  props: OptionPreview['props'];
  brandWords?: { siteName?: string; pageNames?: string[] };
  compact: boolean;
  optionId?: OptionId;
  forCamera?: boolean;
}
