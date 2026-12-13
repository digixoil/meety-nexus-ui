import type { ReactNode } from 'react';
import { cx } from '../classes.ts';

export interface SplitViewProps {
  /** Spans both panes above them, for example notices. */
  top?: ReactNode;
  list: ReactNode;
  /** Its accessible name. */
  detailLabel: string;
  detail: ReactNode;
  /** On phones only one pane fits: then the detail is shown instead of the list. */
  showDetail: boolean;
  listLabelledBy?: string;
}

/**
 * A list beside its details. Each pane scrolls by itself; on phones one pane is shown and the whole
 * view scrolls.
 */
export function SplitView({
  top,
  list,
  detailLabel,
  detail,
  showDetail,
  listLabelledBy,
}: SplitViewProps) {
  return (
    <div className={cx('mn-split', showDetail && 'mn-split-detail')}>
      {top && <div className="mn-split-top">{top}</div>}
      <section className="mn-split-list" aria-labelledby={listLabelledBy}>
        {list}
      </section>
      <aside className="mn-split-pane" aria-label={detailLabel}>
        {detail}
      </aside>
    </div>
  );
}
