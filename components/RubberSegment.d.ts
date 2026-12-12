import type { ReactElement, ReactNode } from 'react';

export type RubberSegmentSize = 'sm' | 'md' | 'lg';

export interface RubberSegmentItem<Value extends string = string> {
  value: Value;
  label: string;
  icon?: ReactNode;
}

export interface RubberSegmentProps<Value extends string = string> {
  items: readonly RubberSegmentItem<Value>[];
  value?: Value;
  defaultValue?: Value;
  onChange?: (value: Value, index: number) => void;
  trackColor?: string;
  thumbColor?: string;
  textColor?: string;
  activeTextColor?: string;
  size?: RubberSegmentSize;
  radius?: number;
  inset?: number;
  equalSlots?: boolean;
  stretch?: number;
  squash?: number;
  speed?: number;
  glide?: number;
  draggable?: boolean;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

declare function RubberSegment<Value extends string = string>(
  props: RubberSegmentProps<Value>,
): ReactElement;

export default RubberSegment;
