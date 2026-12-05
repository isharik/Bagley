import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { IssuePicker } from './IssuePicker';

it('keeps issue discovery inside a milestone form without nested forms or an implicit browse submit', () => {
  const html = renderToStaticMarkup(
    <form aria-label="Milestone">
      <IssuePicker
        repositories={['gnolang/gno']}
        initialRepository="gnolang/gno"
        busy={false}
        onChoose={() => {}}
      />
    </form>,
  );
  expect(html.match(/<form\b/g)).toHaveLength(1);
  expect(html).toMatch(/<button[^>]*type="button"[^>]*>Browse open issues<\/button>/);
});
