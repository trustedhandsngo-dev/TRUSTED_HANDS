import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DataTable } from '@/components/tables/DataTable';

const rows = [{ _id: '1', name: 'Asha', city: 'Pune' }, { _id: '2', name: 'Ravi' }];
const columns = [{ key: 'name', label: 'Name', sort: 'fullName' }, { key: 'city', label: 'City' }];

describe('DataTable', () => {
  it('names the table, fills gaps and labels each cell for narrow screens', () => {
    render(<DataTable caption="Volunteers" columns={columns} rows={rows} />);
    expect(screen.getByRole('table', { name: 'Volunteers' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '—' })).toHaveAttribute('data-label', 'City');
  });

  it('sorts ascending, then descending, and says which way it is sorted', async () => {
    const onSort = vi.fn();
    const { rerender } = render(<DataTable caption="Volunteers" columns={columns} rows={rows} sort="" onSort={onSort} />);
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onSort).toHaveBeenLastCalledWith('fullName');
    rerender(<DataTable caption="Volunteers" columns={columns} rows={rows} sort="fullName" onSort={onSort} />);
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onSort).toHaveBeenLastCalledWith('-fullName');
  });

  it('selects one row or the whole page, keeping choices made on other pages', async () => {
    const onChange = vi.fn();
    render(<DataTable caption="Volunteers" columns={columns} rows={rows} selection={{ ids: ['9'], onChange, label: (row) => row.name }} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ravi' }));
    expect(onChange).toHaveBeenLastCalledWith(['9', '2']);
    await userEvent.click(screen.getAllByRole('checkbox', { name: /Select all on this page/ })[0]);
    expect(onChange).toHaveBeenLastCalledWith(['9', '1', '2']);
  });

  it('lets a wide read-only preview be scrolled with the keyboard', () => {
    render(<DataTable caption="Donation report" columns={columns} rows={rows} scroll />);
    expect(screen.getByRole('region', { name: 'Donation report, scrolls sideways' })).toHaveAttribute('tabindex', '0');
  });
});
