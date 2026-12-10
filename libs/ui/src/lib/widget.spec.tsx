import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Widget } from './widget';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const AlwaysThrows = () => {
  throw new Error('Boom!');
};

describe('Widget', () => {
  it('renders title and content', () => {
    render(
      <Widget title="Prices">
        <div>Content</div>
      </Widget>
    );

    expect(screen.getByText('Prices')).toBeTruthy();
    expect(screen.getByText('Content')).toBeTruthy();
  });

  it('shows fallback and keeps the title when content throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <Widget title="Chart">
        <AlwaysThrows />
      </Widget>
    );

    expect(screen.getByText('Widget unavailable')).toBeTruthy();
    expect(screen.getByText('Boom!')).toBeTruthy();
    expect(screen.getByText('Chart')).toBeTruthy();
  });

  it('recovers after Retry when the error is gone', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;
    const Flaky = () => {
      if (shouldThrow) {
        throw new Error('Temporary problem');
      }
      return <div>Recovered</div>;
    };
    const user = userEvent.setup();

    render(
      <Widget title="Chart">
        <Flaky />
      </Widget>
    );
    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(screen.getByText('Recovered')).toBeTruthy();
  });
});
