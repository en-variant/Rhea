import type { CSSProperties, ReactElement, ReactNode } from 'react';

export interface HoldToSubmitProps {
  children?: ReactNode;
  holdLabel?: string;
  busyLabel?: string;
  duration?: number;
  disabled?: boolean;
  busy?: boolean;
  onComplete?: () => void;
  icon?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export default function HoldToSubmit(props: HoldToSubmitProps): ReactElement;
