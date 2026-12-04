import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ContentBody } from '@/components/common/ContentBody';
import { Ledger } from '@/components/common/Ledger';
import { Pagination } from '@/components/common/Pagination';
import { Button, ButtonLink } from '@/components/common/Button';
import { Async, EmptyState, ErrorDisplay } from '@/components/common/Feedback';
import { SampleBadge, StatusBadge } from '@/components/common/StatusBadge';

describe('ContentBody', () => {
  it('shows HTML in managed text as text and never creates elements from it', () => {
    const { container } = render(<ContentBody text={'## Title\n\n<img src=x onerror=alert(1)>\n\n- <script>bad()</script>'} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Title' })).toBeInTheDocument();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveTextContent('<script>bad()</script>');
    expect(container.querySelector('img, script')).toBeNull();
  });
});

describe('Ledger', () => {
  const bar = () => screen.getByRole('progressbar', { name: 'Verified funding' });

  it('shows verified progress', () => {
    render(<Ledger raised={2500} target={10000} donors={1} />);
    expect(bar()).toHaveAttribute('aria-valuenow', '25');
    expect(screen.getByText('25% reached')).toBeInTheDocument();
    expect(screen.getByText('1 donor')).toBeInTheDocument();
    expect(screen.getByText('verified of ₹10,000')).toBeInTheDocument();
  });

  it('never draws past the end, while stating the real percentage', () => {
    render(<Ledger raised={15000} target={10000} />);
    expect(bar()).toHaveAttribute('aria-valuenow', '100');
    expect(screen.getByText('150% reached')).toBeInTheDocument();
  });

  it('copes with a campaign without a target', () => {
    render(<Ledger raised={0} target={0} />);
    expect(bar()).toHaveAttribute('aria-valuenow', '0');
  });
});

describe('Pagination', () => {
  it('moves between pages and disables the ends', async () => {
    const onChange = vi.fn();
    render(<Pagination meta={{ page: 1, pages: 3, total: 25, limit: 10 }} onChange={onChange} />);
    expect(screen.getByText('Showing 1 to 10 of 25')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('offers a way back from a page that no longer exists', async () => {
    const onChange = vi.fn();
    render(<Pagination meta={{ page: 5, pages: 2, total: 12, limit: 10 }} onChange={onChange} />);
    expect(screen.getByText('Page 5 is empty')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('is absent when there is nothing to page through', () => {
    const { container } = render(<Pagination meta={{ page: 1, pages: 0, total: 0, limit: 10 }} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('buttons and links', () => {
  it('cannot be pressed twice while loading', async () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('opens outside sites safely and renders nothing for an unsafe address', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="https://example.org">Outside</ButtonLink>
        <ButtonLink to="/donate">Donate</ButtonLink>
        <ButtonLink to="javascript:alert(1)">Unsafe</ButtonLink>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Outside' })).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link', { name: 'Donate' })).toHaveAttribute('href', '/donate');
    expect(screen.queryByText('Unsafe')).not.toBeInTheDocument();
  });
});

describe('loading, empty and error states', () => {
  const state = (overrides) => ({ data: null, meta: null, error: null, loading: false, reload: vi.fn(), ...overrides });
  const list = (data) => <ul>{data.map((item) => <li key={item}>{item}</li>)}</ul>;

  it('shows each state in turn', async () => {
    const reload = vi.fn();
    const empty = <EmptyState title="No campaigns yet" />;
    const { rerender } = render(<Async state={state({ loading: true })} empty={empty}>{list}</Async>);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();

    rerender(<Async state={state({ error: { message: 'Server is away' }, reload })} empty={empty}>{list}</Async>);
    expect(screen.getByRole('alert')).toHaveTextContent('Server is away');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reload).toHaveBeenCalled();

    rerender(<Async state={state({ data: [] })} empty={empty}>{list}</Async>);
    expect(screen.getByText('No campaigns yet')).toBeInTheDocument();

    rerender(<Async state={state({ data: ['First'] })} empty={empty}>{list}</Async>);
    expect(screen.getByRole('listitem')).toHaveTextContent('First');
  });

  it('keeps the last results when a later load fails', () => {
    render(<Async state={state({ data: ['Kept'], error: { message: 'Connection lost.' } })}>{list}</Async>);
    expect(screen.getByRole('listitem')).toHaveTextContent('Kept');
    expect(screen.getByRole('alert')).toHaveTextContent('Showing the last results.');
  });

  it('offers no retry button when there is nothing to retry', () => {
    render(<ErrorDisplay error="Gone" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('badges', () => {
  it('writes the status in words and marks sample data only when asked', () => {
    render(<><StatusBadge status="Pending Verification" /><SampleBadge show={false} /></>);
    expect(screen.getByText('Pending Verification')).toBeInTheDocument();
    expect(screen.queryByText('Sample data')).not.toBeInTheDocument();
  });
});
