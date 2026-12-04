import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import VolunteerPage from '@/pages/public/VolunteerPage';
import { mockApi, ok, renderApp } from '../helpers';

const page = {
  title: 'Volunteer with us', summary: 'Edited introduction.', needsReview: false,
  content: '## Why volunteer with us\nAdmin written text.\n\n## Volunteer benefits\n- Certificates',
  items: [{ group: 'Volunteering', question: 'Do I need experience?', answer: 'No.' }],
};

describe('volunteer page', () => {
  it('shows the editable information, stories and questions from the API', async () => {
    mockApi(({ url }) => {
      if (url.includes('/pages/volunteer-information')) return ok(page);
      if (url.includes('/news')) return ok([{ _id: 'n1', slug: 's', title: 'Why I joined', excerpt: 'Sample', category: 'Volunteer Stories', publishedAt: '2026-01-01T00:00:00Z' }]);
      return ok({});
    });
    renderApp(<VolunteerPage />, { path: '/volunteer' });
    expect(await screen.findByText('Edited introduction.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Why volunteer with us' })).toBeInTheDocument();
    expect(screen.getByText('Certificates')).toBeInTheDocument();
    expect(await screen.findByText('Why I joined')).toBeInTheDocument();
    expect(screen.getByText('Do I need experience?')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Apply to volunteer' }).length).toBeGreaterThan(0);
  });

  it('still works when the information page and stories are unavailable', async () => {
    mockApi(() => ({ status: 404, body: { success: false, message: 'Not found' } }));
    renderApp(<VolunteerPage />, { path: '/volunteer' });
    expect(await screen.findByText('How joining works')).toBeInTheDocument();
    expect(screen.queryByText('Volunteer stories')).not.toBeInTheDocument();
  });
});
