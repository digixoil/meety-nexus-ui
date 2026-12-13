import type { ReactNode } from 'react';
import { cx } from '../classes.ts';

export interface ItemRowProps {
  /** An icon or avatar at the start. */
  leading?: ReactNode;
  title: ReactNode;
  /** A line under the title, smaller and muted. */
  meta?: ReactNode;
  /** The id of the control that the title names: the title becomes its label. */
  labelFor?: string;
  /** Controls at the end. */
  trailing?: ReactNode;
  /** Content under the row in the full width, for example a form or a question. */
  below?: ReactNode;
  /** `regular` for settings, `compact` for long lists, `tight` for rows of facts in a box. */
  density?: 'regular' | 'compact' | 'tight';
  /** `li` inside a list. */
  as?: 'div' | 'li';
}

const densities = {
  regular: 'mn:gap-15 mn:py-17',
  compact: 'mn:gap-9 mn:px-4 mn:py-12',
  tight: 'mn:gap-15 mn:py-8 mn:last:border-b-0',
};

/** One line of a list or of settings, with a divider under it. */
export function ItemRow({
  leading,
  title,
  meta,
  labelFor,
  trailing,
  below,
  density = 'regular',
  as: Element = 'div',
}: ItemRowProps) {
  const Title = labelFor ? 'label' : 'span';
  return (
    <Element
      className={cx(
        'mn:flex mn:flex-wrap mn:items-center mn:border-0 mn:border-b mn:border-solid mn:border-border',
        'mn:[&>svg]:size-20 mn:[&>svg]:shrink-0',
        densities[density],
      )}
    >
      {leading}
      <span className="mn:min-w-0 mn:flex-1">
        <Title
          htmlFor={labelFor}
          className={cx(
            'mn:block mn:truncate mn:font-medium',
            density === 'tight' && 'mn:text-xs mn:font-normal mn:text-muted',
            labelFor && 'mn:cursor-pointer',
          )}
        >
          {title}
        </Title>
        {/* The meta line wraps: it may hold dates that must not be cut. */}
        {meta && <span className="mn:block mn:text-caption mn:text-muted">{meta}</span>}
      </span>
      {trailing}
      {below && <div className="mn:min-w-0 mn:flex-[1_1_100%]">{below}</div>}
    </Element>
  );
}
