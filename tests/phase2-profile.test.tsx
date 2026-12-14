// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { FreelancerProfileEditor } from '@/components/freelancers/FreelancerProfileEditor';
import { ClientProfileView } from '@/components/freelancer/ClientProfileView';
import { isCompleteFreelancerProfile, type FreelancerProfileRecord } from '@/lib/freelancers/schema';

const { authFetchMock } = vi.hoisted(() => ({
  authFetchMock: vi.fn(),
}));

vi.mock('@/lib/authFetch', () => ({
  authFetch: authFetchMock,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Phase 2: Freelancer Profile, Portfolio Projects & Client Showcase', () => {
  it('lets a freelancer add portfolio projects, set INR rates, preview as client, and save', async () => {
    authFetchMock.mockImplementation(async (_url: string, init?: RequestInit) => {
      if (!init?.method || init.method === 'GET') {
        return { ok: true, json: async () => ({ profile: null }) };
      }
      return {
        ok: true,
        json: async () => ({
          ok: true,
          profile: {
            displayName: 'Asha Rao',
            headline: '',
            bio: '',
            location: '',
            languages: [],
            industries: [],
            services: [],
            hourlyRate: null,
            currency: 'INR',
            availability: 'available',
            showInDirectory: false,
            hoursPerPageOverride: null,
            portfolio: [],
            servicePrices: [],
          },
        }),
      };
    });

    render(<FreelancerProfileEditor defaultName="Asha Rao" />);

    // Step 1: Basics & location
    fireEvent.change(screen.getByLabelText(/Location/i), { target: { value: 'Bengaluru, India' } });
    fireEvent.change(screen.getByLabelText(/Short bio/i), {
      target: { value: 'Designing fast websites for local bakeries and cafes.' },
    });

    // Step 3: Rates (default INR)
    fireEvent.click(screen.getByRole('button', { name: '3. Rates' }));
    const currencySelect = screen.getByLabelText('Currency') as HTMLSelectElement;
    expect(currencySelect.value).toBe('INR');
    fireEvent.change(screen.getByLabelText(/Hourly rate/i), { target: { value: '2000' } });

    // Step 4: Portfolio Projects
    fireEvent.click(screen.getByRole('button', { name: '4. Projects' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add your first project' }));
    fireEvent.change(screen.getByLabelText(/Project title/i), { target: { value: 'Corner Bakehouse' } });
    fireEvent.change(screen.getByLabelText(/Your role/i), { target: { value: 'Lead Designer' } });
    fireEvent.change(screen.getByLabelText(/^Description/i), {
      target: { value: 'Menu showcase and custom order enquiry site.' },
    });

    // Toggle Preview as client and verify project & rate appear
    fireEvent.click(screen.getByRole('button', { name: 'Preview as client' }));
    expect(screen.getByText('Corner Bakehouse')).toBeInTheDocument();
    expect(screen.getByText('Lead Designer')).toBeInTheDocument();
    expect(screen.getByText(/Bengaluru, India/)).toBeInTheDocument();

    // Save profile
    fireEvent.click(screen.getByRole('button', { name: 'Back to editor' }));
    const saveButton = screen.getByRole('button', { name: 'Save profile' });
    await waitFor(() => expect(saveButton).toBeEnabled());
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText('Freelancer profile saved.')).toBeInTheDocument();
    });

    const putCall = authFetchMock.mock.calls.find((call) => call[1]?.method === 'PUT');
    expect(putCall).toBeTruthy();
    const sentBody = JSON.parse(putCall![1].body as string);
    expect(sentBody.currency).toBe('INR');
    expect(sentBody.hourlyRate).toBe(2000);
    expect(sentBody.portfolio).toHaveLength(1);
    expect(sentBody.portfolio[0].title).toBe('Corner Bakehouse');
  });

  it('renders portfolio projects, service starting prices, and rates on ClientProfileView', () => {
    render(
      <ClientProfileView
        profile={{
          id: 'fl-1',
          name: 'Asha Rao',
          headline: 'Frontend Specialist',
          bio: 'Clean web builds.',
          location: 'Mumbai',
          languages: ['English', 'Hindi'],
          skills: ['Full Website', 'Design'],
          hourlyRate: { amount: 2500, currency: 'INR' },
          servicePrices: [{ service: 'Full Website', amount: 35000, currency: 'INR' }],
          experienceYears: 4,
          availability: 'available',
          portfolioUrl: '',
          completedProjects: 12,
          rheaCompleted: 2,
          portfolioProjects: [
            {
              title: 'Timber Studio',
              role: 'Full Build',
              description: 'Architectural portfolio with gallery.',
              url: 'https://example.com',
            },
          ],
        }}
      />,
    );

    expect(screen.getByText('Timber Studio')).toBeInTheDocument();
    expect(screen.getByText('Full Build')).toBeInTheDocument();
    expect(screen.getByText('Starting prices per service')).toBeInTheDocument();
    expect(screen.getByText(/Mumbai/)).toBeInTheDocument();
  });

  it('validates profile completeness correctly', () => {
    const base: FreelancerProfileRecord = {
      userId: 'u1',
      displayName: 'Asha',
      headline: 'Web designer',
      bio: '',
      location: '',
      languages: ['English'],
      industries: ['Hospitality & Food'],
      services: ['Full Website'],
      hourlyRate: null,
      currency: 'INR',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
      portfolio: [],
      servicePrices: [],
      isDemo: false,
      updatedAt: '',
    };
    expect(isCompleteFreelancerProfile(base)).toBe(false);
    expect(
      isCompleteFreelancerProfile({
        ...base,
        bio: 'Experienced builder',
        location: 'Bengaluru',
        hourlyRate: 1500,
      }),
    ).toBe(true);
  });
});
