// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthProvider';
vi.mock('next/navigation', () => ({useRouter:()=>({replace:vi.fn()})}));
function Session() {
  const {user,loading} = useAuth();
  return <p>{loading?'Checking':user?.name ?? 'Signed out'}</p>;
}
afterEach(()=>{cleanup(); vi.unstubAllGlobals();});
it('recovers an expired access session on full-page navigation', async () => {
  const fetch = vi.fn().mockResolvedValueOnce({ok:true,json:async()=>({user:null,canRefresh:true,accountsAvailable:true})})
    .mockResolvedValueOnce({ok:true,json:async()=>({user:{id:'client1',name:'Signed in client',role:'client',email:'client@example.com'}})});
  vi.stubGlobal('fetch',fetch);
  render(<AuthProvider><Session/></AuthProvider>);
  await screen.findByText('Signed in client');
  expect(fetch).toHaveBeenCalledWith('/api/auth/refresh',expect.objectContaining({method:'POST'}));
});
it('does not attempt to refresh an anonymous session', async () => {
  const fetch = vi.fn().mockResolvedValue({ok:true,json:async()=>({user:null,canRefresh:false,accountsAvailable:true})});
  vi.stubGlobal('fetch',fetch);
  render(<AuthProvider><Session/></AuthProvider>);
  await screen.findByText('Signed out'); expect(fetch).toHaveBeenCalledTimes(1);
});
