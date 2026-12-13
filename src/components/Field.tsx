import type { ComponentPropsWithRef } from 'react';
import { cx, focusRing } from '../classes.ts';

const control = cx(
  focusRing,
  'mn:m-0 mn:min-h-40 mn:min-w-0 mn:rounded-sm mn:border mn:border-solid mn:border-border mn:bg-raised mn:px-10 mn:py-8',
  'mn:[font:inherit] mn:text-text mn:disabled:opacity-45',
);

export interface TextFieldProps extends Omit<
  ComponentPropsWithRef<'input'>,
  'className' | 'style'
> {
  /** Shown above the field, and its accessible name. */
  label: string;
}

/** A labelled text field. Control it like a native input; `ref` reaches the input. */
export function TextField({ label, ...props }: TextFieldProps) {
  return (
    <label className="mn:grid mn:min-w-0 mn:gap-4">
      {label}
      <input className={control} {...props} />
    </label>
  );
}

export type SelectProps = Omit<ComponentPropsWithRef<'select'>, 'className' | 'style'>;

/** A native select; name it with a label (`id`) or `aria-label`. */
export function Select(props: SelectProps) {
  return <select className={cx('mn-select', control)} {...props} />;
}
