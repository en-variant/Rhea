// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SendBriefModal } from './SendBriefModal';
import { useRheaStore } from '@/lib/store';
import type { PublicFreelancerProfile } from '@/lib/freelancers/schema';
import type { AuthUser } from '@/lib/auth';
const { authFetch, push, auth } = vi.hoisted(() => ({
  authFetch: vi.fn(), push: vi.fn(), auth: { user: null as AuthUser | null, loading: false },
}));
vi.mock('@/components/auth/AuthProvider', () => ({useAuth: () => ({...auth, authFetch})}));
vi.mock('next/navigation', () => ({useRouter: () => ({push})}));
const profile = { userId:'freelancer1', displayName:'Freelancer One' } as PublicFreelancerProfile;
const client: AuthUser = { id:'client1', role:'client', email:'client@example.com', name:'Client' };
function mount() {return render(<SendBriefModal freelancer={profile} snapshotId="snap_test" onClose={vi.fn()}/>);}
beforeEach(() => {
  sessionStorage.clear();
  auth.user = client; auth.loading = false;
  useRheaStore.getState().setUser(null);
  authFetch.mockReset(); push.mockReset();
});
afterEach(cleanup);
describe('send brief from directory', () => {
  it('uses session identity even after editor state was lost on navigation', async () => {
    authFetch.mockResolvedValue({ ok:true, json:async()=>({ok:true,conversation:{id:'conv_test'}}) });
    mount();
    expect(screen.queryByText('Create an account')).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox'), {target:{value:'Please review'}});
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button',{name:'Send my brief'}));
    await vi.waitFor(()=>expect(push).toHaveBeenCalledWith('/inbox/conv_test'));
    expect(authFetch).toHaveBeenCalledWith('/api/conversations',expect.objectContaining({
      method:'POST', body:JSON.stringify({freelancerUserId:'freelancer1',snapshotId:'snap_test',note:'Please review',consentConfirmed:true}),
    }));
  });
  it('does not display registration while session is loading', () => {
    auth.user = null; auth.loading = true;
    mount(); expect(screen.getByRole('status')).toHaveTextContent('Checking your session');
    expect(screen.queryByText('Create an account')).not.toBeInTheDocument();
  });
  it('requires sign in for guests and rejects sending as a freelancer', () => {
    auth.user = {...client,guest:true};
    const {rerender} = mount();
    expect(screen.getByText('Create an account')).toBeInTheDocument();
    auth.user = {...client,role:'freelancer'};
    rerender(<SendBriefModal freelancer={profile} snapshotId="snap_test" onClose={vi.fn()}/>);
    expect(screen.getByRole('alert')).toHaveTextContent('separate client account');
    expect(authFetch).not.toHaveBeenCalled();
  });
  it('displays the actual server error and stays in dialog', async () => {
    authFetch.mockResolvedValue({ok:false,json:async()=>({message:'You already sent this brief to this freelancer.'})});
    mount();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button',{name:'Send my brief'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('You already sent this brief');
    expect(push).not.toHaveBeenCalled();
  });
  it('reports an HTTP server failure instead of mislabeling it as a network error', async () => {
    authFetch.mockResolvedValue({ ok:false, status:500, json:async()=>{throw new Error('not JSON');} });
    mount();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button',{name:'Send my brief'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('server could not send your brief');
    expect(screen.getByRole('alert')).not.toHaveTextContent('Network error');
    expect(push).not.toHaveBeenCalled();
  });
});
