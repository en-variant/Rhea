import type {
  ComponentPropsWithoutRef,
  CSSProperties,
  ElementType,
  ReactElement,
  ReactNode,
} from 'react';

interface HoverFillCardOwnProps {
  as?: ElementType;
  children: ReactNode;
  fill?: string;
  ink?: string;
  padding?: string;
  duration?: number;
  lift?: boolean;
  className?: string;
  style?: CSSProperties;
}

export type HoverFillCardProps<Tag extends ElementType = 'div'> =
  HoverFillCardOwnProps &
  Omit<
    ComponentPropsWithoutRef<Tag>,
    keyof HoverFillCardOwnProps | 'as' | 'children' | 'className' | 'style'
  > & { as?: Tag };

declare function HoverFillCard<Tag extends ElementType = 'div'>(
  props: HoverFillCardProps<Tag>,
): ReactElement;

export default HoverFillCard;
