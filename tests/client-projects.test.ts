// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRheaStore } from '@/lib/store';
import { useDesignStore } from '@/lib/studio/store';
import { activeClientProject, closeClientProject, flushClientProject, localClientProjects,
  mergeClientProjects, openClientProject, snapshotProject, storedActiveProject } from '@/lib/client-projects';
import type { AuthUser } from '@/lib/auth';
const client: AuthUser = { id: 'client-a', name: 'Client A', email: 'a@example.test', role: 'client' };
const other: AuthUser = { id: 'client-b', name: 'Client B', email: 'b@example.test', role: 'client' };
afterEach(() => { closeClientProject(); localStorage.clear(); sessionStorage.clear(); vi.unstubAllGlobals(); });

describe('client project lifecycle', () => {
  it('saves one stable record, changes it, reopens the brief and isolates accounts', async () => {
    const save = vi.fn(async () => ({ ok: true, json: async () => ({ ok: true, brief: { updatedAt: new Date().toISOString() } }) }));
    vi.stubGlobal('fetch', save);
    openClientProject(client);
    const s = useRheaStore.getState();
    s.setText('A bakery website with a contact form.');
    s.runAnalysis();
    s.setCurrentStep(4);
    const first = activeClientProject(client.id)!;
    expect(first.state.draft.currentStep).toBe(4);
    expect(await flushClientProject()).toBe(true);
    useRheaStore.getState().setText('A bakery website with a contact form and menu.');
    useRheaStore.getState().runAnalysis();
    useRheaStore.getState().setCurrentStep(4);
    useDesignStore.getState().ensureSeeded(useRheaStore.getState().analysis, [], { requestText: 'Bakery website', siteName: 'Bakery' });
    await flushClientProject();
    expect(save).toHaveBeenCalledTimes(2);
    const second = activeClientProject(client.id)!;
    expect(second._id).toBe(first._id);
    expect(localClientProjects(client.id)).toHaveLength(1);
    expect(storedActiveProject(client.id)?._id).toBe(first._id);
    expect(localClientProjects(other.id)).toEqual([]);
    closeClientProject();
    openClientProject(other);
    expect(useRheaStore.getState().text).toBe('');
    expect(useDesignStore.getState().doc).toBeNull();
    closeClientProject();
    openClientProject(client, second);
    await flushClientProject();
    expect(useRheaStore.getState().text).toContain('and menu');
    expect(useRheaStore.getState().currentStep).toBe(4);
    expect(useDesignStore.getState().doc).toEqual(second.state.design);
    expect(second.state.design).not.toBeNull();
  });
  it('keeps local work when network saving fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    openClientProject(client);
    useRheaStore.getState().setText('Need a portfolio website.');
    expect(await flushClientProject()).toBe(false);
    const saved = localClientProjects(client.id)[0];
    expect(saved.state.draft.text).toBe('Need a portfolio website.');
    expect(mergeClientProjects([], [saved])).toEqual([saved]);
  });
  it('reopens legacy snapshots as editable briefs with separate identity', () => {
    const p = snapshotProject({
      id: 'snap_1', ownerUserId: client.id, briefKey: 'old', version: 2, hash: 'hash', title: 'Legacy brief',
      isPublic: false, createdAt: '2026-12-13T10:00:00Z',
      state: { projectType: 'website', text: 'A portfolio website', answers: [], analysisItems: [],
        editedBriefValues: { pages: 'Three pages' }, design: null },
      summary: { confirmedCount: 0, unclearCount: 0, missingCount: 0, pagesCount: 0, sectionsCount: 0, photosCount: 0 },
    });
    expect(p.state.draft.currentStep).toBe(4);
    expect(p.state.draft.editedBriefValues).toEqual({ pages: 'Three pages' });
    expect(p._id).toBe('client-snapshot-snap_1');
  });
  it('preserves sessionTopicIds across logout and login so question count does not shrink', () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    openClientProject(client);
    useRheaStore.getState().setText('Need a cafe website with a menu.');
    useRheaStore.getState().runAnalysis(true);
    const items = useRheaStore.getState().analysis?.items ?? [];
    const openTopicIds = items.filter((item) => item.label !== 'confirmed').map((item) => item.topicId);
    useRheaStore.getState().startDecisionSession(openTopicIds);
    for (const item of items.filter((i) => openTopicIds.includes(i.topicId)).slice(0, 17)) {
      useRheaStore.getState().saveAnswer({
        itemId: item.id,
        topicId: item.topicId,
        choice: 'A',
        value: 'Option A',
        status: 'confirmed',
        at: '2026-12-14T10:00:00Z',
      });
    }
    const saved = localClientProjects(client.id)[0];
    expect(saved.state.draft.ui?.sessionTopicIds.length).toBe(openTopicIds.length);
    useRheaStore.getState().setUser(null);
    openClientProject(client, saved);
    expect(useRheaStore.getState().ui.sessionTopicIds.length).toBe(openTopicIds.length);
  });
});
