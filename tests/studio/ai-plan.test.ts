import { describe, expect, it } from 'vitest';
import { validateAndMergeAiPlan } from '@/lib/studio/aiPlan';
import { BLOCK_CATALOG_MAP } from '@/lib/studio/blocks';
import { NEVER_SUGGEST_ALWAYS, planLayout } from '@/lib/studio/plan';
import { useDesignStore } from '@/lib/studio/store';
import { understandRequest } from '@/lib/studio/understand';

const TWELVE_BUSINESS_FIXTURES = [
  { name: 'Cafe', text: 'I run a cozy neighbourhood cafe with espresso, pastries, and brunch menu.', expectedType: 'cafe_restaurant' },
  { name: 'Law firm', text: 'We are a family law firm helping clients with legal advice and consultations.', expectedType: 'professional_services' },
  { name: 'Portfolio', text: 'I am a freelance photographer and designer showcasing my creative portfolio.', expectedType: 'portfolio_creative' },
  { name: 'Agency', text: 'We are a digital marketing agency offering strategy, branding, and case studies.', expectedType: 'agency_consulting' },
  { name: 'Salon', text: 'Hair salon and beauty spa offering haircuts, colouring, and online appointments.', expectedType: 'beauty_salon' },
  { name: 'Clinic', text: 'Dental clinic for checkups, teeth whitening, and patient bookings.', expectedType: 'health_clinic' },
  { name: 'Tutoring', text: 'Math and science tutor offering GCSE lessons and workshops.', expectedType: 'education_coaching' },
  { name: 'Fitness', text: 'Fitness studio offering personal training, yoga, and pilates classes.', expectedType: 'fitness_wellness' },
  { name: 'Trades', text: 'Local plumber and electrician for emergency repairs and free quotes.', expectedType: 'home_services_trades' },
  { name: 'Events', text: 'Wedding planner and catering service for parties and corporate events.', expectedType: 'events_wedding' },
  { name: 'SaaS', text: 'A SaaS app for team time tracking with monthly plans and product tour.', expectedType: 'tech_startup' },
  { name: 'Charity', text: 'Nonprofit community charity supporting local food drives and volunteers.', expectedType: 'nonprofit_community' },
] as const;

describe('Smart & AI Planning (Spec 4 B-C & Spec 5 A)', () => {
  it('plans all 12 business fixtures with distinct types and zero unrequested never-suggest sections', () => {
    for (const fixture of TWELVE_BUSINESS_FIXTURES) {
      const understanding = understandRequest(fixture.text, null, []);
      expect(understanding.businessType.id).toBe(fixture.expectedType);
      const plan = planLayout(understanding, null, [], { requestText: fixture.text });
      const allKeys = plan.pages.flatMap((p) => p.blocks.map((b) => b.sectionKey));
      for (const forbidden of NEVER_SUGGEST_ALWAYS) {
        expect(allKeys).not.toContain(forbidden);
      }
    }
  });

  it('respects negations even if the section keyword appears', () => {
    const text = 'I own a bakery cafe. I do not want a blog or a shop.';
    const understanding = understandRequest(text, null, []);
    const plan = planLayout(understanding, null, [], { requestText: text });
    const allKeys = plan.pages.flatMap((p) => p.blocks.map((b) => b.sectionKey));
    expect(allKeys).not.toContain('blogList');
    expect(allKeys).not.toContain('shopGrid');
  });

  it('gives Hindi requests businessType other with low confidence', () => {
    const text = 'मुझे अपनी दुकान के लिए एक वेबसाइट चाहिए';
    const understanding = understandRequest(text, null, []);
    expect(understanding.businessType.id).toBe('other');
    expect(understanding.businessType.confidence).toBe('low');
  });

  it('drops hostile AI output (unquoted shopGrid, markup, injection) and falls back cleanly', () => {
    const req = 'I run a quiet local cafe serving coffee and cakes.';
    const understanding = understandRequest(req, null, []);
    const rulesPlan = planLayout(understanding, null, [], { requestText: req });

    const hostileJson = JSON.stringify({
      businessType: 'cafe_restaurant',
      confidence: 'high',
      look: 'warmFriendly',
      photoCategory: 'cafe_coffee',
      palette: { reason: 'Warm cafe tones <script>alert(1)</script>' },
      pages: [
        {
          name: 'Home',
          purpose: 'Main page',
          sections: [
            {
              key: 'shopGrid',
              variant: 'grid',
              why: 'Sell products online',
              basis: 'common',
            },
          ],
        },
      ],
      commonRequirements: [],
    });

    const res = validateAndMergeAiPlan(hostileJson, req, understanding, rulesPlan);
    expect(res.fallback).toBe(true);
    expect(res.note).toBe('Standard suggestions used.');
    const allKeys = res.mergedPlan.pages.flatMap((p) => p.blocks.map((b) => b.sectionKey));
    expect(allKeys).not.toContain('shopGrid');
  });

  it('enforces page cap (max 3) and site suggestion cap (max 6) on AI suggestions', () => {
    const req = 'We are a cozy cafe with coffee, menu, testimonials, gallery, team, and faq.';
    const understanding = understandRequest(req, null, []);
    const rulesPlan = planLayout(understanding, null, [], { requestText: req });

    const validAiJson = JSON.stringify({
      businessType: { id: 'cafe_restaurant', confidence: 'high' },
      look: 'warmFriendly',
      photoCategory: 'cafe_coffee',
      palette: { candidates: ['Coffee'], reason: 'Warm espresso palette' },
      fontPair: 'classic',
      pages: [
        {
          name: 'Home',
          purpose: 'Welcome guests',
          sections: [
            { key: 'menuList', variant: BLOCK_CATALOG_MAP.menuList.variants[0], why: 'Show coffee and cakes', basis: 'quote', quote: 'menu' },
            { key: 'testimonials', variant: BLOCK_CATALOG_MAP.testimonials.variants[0], why: 'Show guest reviews', basis: 'quote', quote: 'testimonials' },
            { key: 'gallery', variant: BLOCK_CATALOG_MAP.gallery.variants[0], why: 'Show interior photos', basis: 'quote', quote: 'gallery' },
            { key: 'team', variant: BLOCK_CATALOG_MAP.team.variants[0], why: 'Show baristas', basis: 'quote', quote: 'team' },
            { key: 'faq', variant: BLOCK_CATALOG_MAP.faq.variants[0], why: 'Answer common questions', basis: 'quote', quote: 'faq' },
          ],
        },
      ],
      commonRequirements: [
        { title: 'Opening hours', why: 'Guests check when you open', sectionKey: 'openingHours', level: 'must' },
      ],
    });

    const res = validateAndMergeAiPlan(validAiJson, req, understanding, rulesPlan);
    expect(res.fallback).toBe(false);
    const homePage = res.mergedPlan.pages[0];
    expect(homePage.blocks.length).toBeLessThanOrEqual(3);
    expect(res.mergedPlan.suggestions.length).toBeLessThanOrEqual(6);
    expect(res.commonRequirements).toHaveLength(1);

    // Apply AI plan to store
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [], { requestText: req, siteName: 'Bean Cafe' });
    const applyRes = store.applyAiPlan(res.mergedPlan, null, [], {
      requestText: req,
      siteName: 'Bean Cafe',
    });
    expect(applyRes.ok).toBe(true);
    expect(useDesignStore.getState().doc?.pages.length).toBeGreaterThanOrEqual(1);
  });
});
