import type { ComponentPropsWithRef } from 'react';
import { cx, focusRing } from '../classes.ts';

export type SwitchProps = Omit<ComponentPropsWithRef<'input'>, 'className' | 'style' | 'type'>;

/** A native checkbox that looks like a switch. Name it with a label (`id`) or `aria-label`. */
export function Switch(props: SwitchProps) {
  return <input type="checkbox" role="switch" className={cx('mn-switch', focusRing)} {...props} />;
}
