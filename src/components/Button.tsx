import type { ComponentPropsWithRef, ReactNode } from 'react';
import { bareButton, cx, focusRing } from '../classes.ts';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

export interface ButtonProps extends Omit<ComponentPropsWithRef<'button'>, 'className' | 'style'> {
  /** `primary` for the main action of a view, `danger` for one that cannot be undone. */
  variant?: ButtonVariant;
  /** Shown before the text; decorative. */
  icon?: ReactNode;
  /** Takes the free width in a row of buttons. */
  grow?: boolean;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'mn:border-accent mn:bg-accent mn:text-on-accent',
  secondary: 'mn:border-border mn:bg-raised mn:text-text',
  danger: 'mn:border-danger mn:bg-danger-soft mn:text-danger',
};

/** A text button. The type is `button` unless set: no form is sent by mistake. */
export function Button({
  variant = 'secondary',
  icon,
  grow,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        bareButton,
        focusRing,
        'mn:inline-flex mn:min-h-40 mn:items-center mn:justify-center mn:gap-7 mn:rounded-md mn:border mn:border-solid mn:px-12 mn:py-10',
        'mn:text-sm mn:leading-normal mn:font-heavy mn:whitespace-nowrap mn:enabled:hover:brightness-93',
        'mn:[&_svg]:size-17 mn:[&_svg]:shrink-0',
        grow && 'mn:flex-1',
        variants[variant],
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
