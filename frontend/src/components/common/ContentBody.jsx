import { Fragment } from 'react';
import { parseContent } from '@/utils/content';

/** Renders managed text as React elements. HTML in the source is shown as text, never executed. */
export function ContentBody({ text, className = '' }) {
  if (!text) return null;
  return (
    <div className={`prose-content ${className}`}>
      {parseContent(text).map((block, index) => {
        if (block.type === 'heading') return <h2 key={index}>{block.text}</h2>;
        if (block.type === 'list') return <ul key={index}>{block.items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
        return (
          <p key={index}>
            {block.text.split('\n').map((line, i) => <Fragment key={i}>{i > 0 && <br />}{line}</Fragment>)}
          </p>
        );
      })}
    </div>
  );
}
