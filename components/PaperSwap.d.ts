import type {
  CSSProperties,
  ForwardRefExoticComponent,
  ReactNode,
  RefAttributes,
} from 'react';

export interface PaperSwapHandle {
  swap(update: () => void): Promise<void>;
  prepare(): Promise<string | null>;
}

export interface PaperSwapProps {
  children: ReactNode;
  crumpleDuration?: number;
  crumpleAmount?: number;
  fadeMs?: number;
  snapshotScale?: number;
  className?: string;
  style?: CSSProperties;
}

declare const PaperSwap: ForwardRefExoticComponent<
  PaperSwapProps & RefAttributes<PaperSwapHandle>
>;

export default PaperSwap;
