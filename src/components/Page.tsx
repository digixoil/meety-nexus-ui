import { useId, type ReactNode } from 'react';

/**
 * A page of an application: a heading and its content, not wider than a text is easy to read. The
 * page is a region named by its heading.
 */
export function Page({ title, children }: { title: ReactNode; children: ReactNode }) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="mn:w-full mn:max-w-680 mn:p-26 mn:max-[560px]:px-16 mn:max-[560px]:py-20"
    >
      <h2 id={titleId} className="mn:m-0 mn:mb-4 mn:text-2xl mn:font-heavy mn:tracking-[-0.7px]">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A heading of a part of a page. */
export function SectionHeading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3 id={id} className="mn:m-0 mn:mt-26 mn:text-base mn:font-bold">
      {children}
    </h3>
  );
}
