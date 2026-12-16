/** Joins class names, skipping empty ones. */
export const cx = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

/** Shared by every focusable control. Class names stay whole, so that the build finds them. */
export const focusRing =
  'mn:focus-visible:outline-2 mn:focus-visible:outline-solid mn:focus-visible:outline-accent mn:focus-visible:outline-offset-3';

/** The same ring around a control that holds a text field: a field is always focused visibly. */
export const focusRingWithin =
  'mn:focus-within:outline-2 mn:focus-within:outline-solid mn:focus-within:outline-accent mn:focus-within:outline-offset-3';

/** A native button without the browser's own look: see base.css. */
export const bareButton = 'mn-bare mn:disabled:cursor-default mn:disabled:opacity-45';
