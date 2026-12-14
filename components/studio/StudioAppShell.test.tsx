// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { useRheaStore } from '@/lib/store';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';
import { StudioAppShell } from './StudioAppShell';

const navigation = vi.hoisted(() => ({
  pathname: '/studio',
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: navigation.push }),
}));

vi.mock('@/components/TransitionProvider', () => ({
  useWorkspaceTransition: () => vi.fn(),
}));

afterEach(() => {
  cleanup();
  navigation.pathname = '/studio';
  navigation.push.mockClear();
  useRheaStore.setState(useRheaStore.getInitialState(), true);
  useDesignStore.setState(useDesignStore.getInitialState(), true);
});

describe('StudioAppShell', () => {
  it('keeps global and workflow navigation visible and highlights the Puzzle board', () => {
    const { container } = render(<StudioAppShell><div>Puzzle canvas</div></StudioAppShell>);

    expect(container.firstElementChild).toHaveClass('lg:h-dvh', 'lg:overflow-hidden');
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Workspace' })).toHaveAttribute('href', '/workspace');
    expect(screen.getByRole('link', { name: 'Find freelancers' })).toHaveAttribute('href', '/freelancers');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('navigation', { name: 'Workflow steps' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Puzzle board' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: /3\.?\s*Decide/ })).toBeEnabled();
    expect(screen.getByRole('main')).toHaveClass('flex-1', 'lg:min-h-0');
    expect(screen.getByText('Puzzle canvas')).toBeInTheDocument();
  });

  it('highlights Decide on the onboarding gate and keeps sketch data while selecting a stage', () => {
    navigation.pathname = '/studio/gate';
    const flow = useRheaStore.getState();
    flow.setUser({ id: 'shell-client', email: 'shell@example.test', name: 'Client', role: 'client' });
    flow.setText('A small bakery website');
    flow.runAnalysis();
    useRheaStore.getState().setCurrentStep(3);
    const designDocument = seedFromAnswers(null, [], { requestText: 'A small bakery website' });
    useDesignStore.setState({ doc: designDocument });
    render(<StudioAppShell><h1>Questions done. Want to sketch how your site could look?</h1></StudioAppShell>);

    expect(screen.getByRole('button', { name: /3\.?\s*Decide/ })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: /1\.?\s*Paste/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /2\.?\s*Preview/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /4\.?\s*Brief/ })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: /4\.?\s*Brief/ }));

    expect(useRheaStore.getState().currentStep).toBe(4);
    expect(useDesignStore.getState().doc).toBe(designDocument);
    expect(navigation.push).toHaveBeenCalledWith('/workspace');
  });
});
