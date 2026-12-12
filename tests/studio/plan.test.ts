import { describe, expect, it } from 'vitest';
import {
  ALL_SPEC_SECTION_KEYS,
  planLayout,
  REGISTERED_BLOCK_KEYS,
} from '@/lib/studio/plan';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';
import { understandRequest } from '@/lib/studio/understand';

const ALL_KEYS_SET = new Set<string>(ALL_SPEC_SECTION_KEYS);

describe('Spec 4 C: planLayout', () => {
  it('I.1: cosy cafe with menu and opening hours', () => {
    const req = 'We run a cosy cafe and want a menu and opening hours.';
    const u = understandRequest(req, null, []);
    const plan = planLayout(u, null, [], {
      requestText: req,
      registeredKeys: ALL_KEYS_SET,
    });

    expect(plan.type).toBe('cafe_restaurant');
    expect(plan.look).toBe('warmFriendly');
    expect(plan.photoCategory).toBe('cafe');

    const allBlocks = plan.pages.flatMap((p) => p.blocks);
    const solidKeys = allBlocks
      .filter((b) => b.level === 'explicit' || b.level === 'answered')
      .map((b) => b.sectionKey);
    const suggestedKeys = plan.suggestions.map((s) => s.sectionKey);

    expect(solidKeys).toEqual(expect.arrayContaining(['menuList', 'openingHours']));
    expect(suggestedKeys).toEqual(
      expect.arrayContaining(['cardGrid', 'gallery', 'aboutBio', 'mapLocation']),
    );
    expect(allBlocks.map((b) => b.sectionKey)).not.toContain('shopGrid');
    expect(allBlocks.map((b) => b.sectionKey)).not.toContain('blogList');
    expect(allBlocks.map((b) => b.sectionKey)).not.toContain('pricingTable');
    expect(allBlocks.map((b) => b.sectionKey)).not.toContain('loginForm');
  });

  it('I.2: coffee shop, no blog -> no shopGrid and excluded blog note', () => {
    const req = 'We have a coffee shop, no blog.';
    const u = understandRequest(req, null, []);
    const plan = planLayout(u, null, [], {
      requestText: req,
      registeredKeys: ALL_KEYS_SET,
    });

    expect(plan.type).toBe('cafe_restaurant');
    const keys = plan.pages.flatMap((p) => p.blocks.map((b) => b.sectionKey));
    expect(keys).not.toContain('shopGrid');
    expect(keys).not.toContain('blogList');
    expect(plan.notes.some((n) => n.text.includes('You said no blog, so none was added.'))).toBe(
      true,
    );
  });

  it('I.3: sell handmade candles online and pay by card', () => {
    const req = 'I sell handmade candles online and want people to pay by card.';
    const u = understandRequest(req, null, []);
    const plan = planLayout(u, null, [], {
      requestText: req,
      registeredKeys: ALL_KEYS_SET,
    });

    expect(plan.type).toBe('retail_shop');
    const pageNames = plan.pages.map((p) => p.name);
    expect(pageNames).toEqual(
      expect.arrayContaining(['Shop', 'Cart', 'Checkout', 'Order confirmed']),
    );
    const keys = plan.pages.flatMap((p) => p.blocks.map((b) => b.sectionKey));
    expect(keys).toEqual(
      expect.arrayContaining(['shopGrid', 'cart', 'checkoutForm', 'orderConfirmation']),
    );
  });

  it('I.4: wedding photographer, elegant, black and gold -> black main, no pricing/booking', () => {
    const req = 'Portfolio for a wedding photographer, elegant, black and gold.';
    const u = understandRequest(req, null, []);
    const plan = planLayout(u, null, [], {
      requestText: req,
      registeredKeys: ALL_KEYS_SET,
    });

    expect(plan.palette.main).toBe('#111111');
    expect(plan.look).toBe('warmFriendly');
    const keys = plan.pages.flatMap((p) => p.blocks.map((b) => b.sectionKey));
    expect(keys).not.toContain('pricingTable');
    expect(keys).not.toContain('bookingForm');
  });

  it('I.5: dental clinic, calm and trustworthy, blue -> bookingForm suggested', () => {
    const req = 'Dental clinic, calm and trustworthy, blue.';
    const u = understandRequest(req, null, []);
    const plan = planLayout(u, null, [], {
      requestText: req,
      registeredKeys: ALL_KEYS_SET,
    });

    expect(plan.type).toBe('health_clinic');
    expect(plan.palette.main).toBe('#1565C0');
    const booking = plan.suggestions.find((s) => s.sectionKey === 'bookingForm');
    expect(booking).toBeDefined();
    expect(booking?.level).toBe('suggested');
  });

  it('I.6: generic request -> other, no shop/blog/sign-in/payments', () => {
    const req = 'We need a website.';
    const u = understandRequest(req, null, []);
    const plan = planLayout(u, null, [], {
      requestText: req,
      registeredKeys: ALL_KEYS_SET,
    });

    expect(plan.type).toBe('other');
    const keys = plan.pages.flatMap((p) => p.blocks.map((b) => b.sectionKey));
    expect(keys).not.toContain('shopGrid');
    expect(keys).not.toContain('blogList');
    expect(keys).not.toContain('loginForm');
    expect(keys).not.toContain('checkoutForm');
  });

  it('enforces caps: max 6 suggestions overall and max 3 non-starter sections per page', () => {
    const req = 'We run a cosy cafe.';
    const u = understandRequest(req, null, []);
    const plan = planLayout(u, null, [], {
      requestText: req,
      registeredKeys: ALL_KEYS_SET,
    });

    expect(plan.suggestions.length).toBeLessThanOrEqual(6);
    for (const pg of plan.pages) {
      expect(pg.blocks.filter((b) => b.level !== 'starter').length).toBeLessThanOrEqual(3);
    }
  });

  it('skips unregistered section keys quietly without throwing', () => {
    const req = 'We run a cosy cafe and want a menu and opening hours.';
    const u = understandRequest(req, null, []);
    const subset = new Set(['gallery', 'contactForm']);
    const plan = planLayout(u, null, [], {
      requestText: req,
      registeredKeys: subset,
    });

    const keys = plan.pages.flatMap((p) => p.blocks.map((b) => b.sectionKey));
    for (const k of keys) {
      expect(subset.has(k)).toBe(true);
    }
    expect(keys).not.toContain('menuList');
  });

  it('replanning preserves touched blocks in store', () => {
    const doc = seedFromAnswers(null, [], {
      requestText: 'We run a cosy cafe.',
    });
    useDesignStore.setState({ doc, history: [], future: [] });

    const home = useDesignStore.getState().doc!.pages[0];
    const gallery = home.blocks.find((b) => b.type === 'gallery');
    if (gallery) {
      useDesignStore
        .getState()
        .updateBlockProps(home.id, gallery.id, { background: 'surface' });
    }

    useDesignStore
      .getState()
      .replanBusinessType('tech_startup', null, [], {
        requestText: 'We run a cosy cafe.',
      });

    const updated = useDesignStore.getState().doc!;
    if (gallery) {
      const stillThere = updated.pages[0].blocks.find((b) => b.id === gallery.id);
      expect(stillThere?.touched).toBe(true);
    }
  });

  it('C.8: every sectionKey in C.5 and C.3 exists in the block registry', () => {
    for (const key of ALL_SPEC_SECTION_KEYS) {
      const normalized = key === 'textSection' ? 'text' : key;
      expect(REGISTERED_BLOCK_KEYS.has(normalized), `Missing block: ${key}`).toBe(true);
    }
  });
});
