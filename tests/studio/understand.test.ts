import { describe, expect, it } from 'vitest';
import { understandRequest } from '@/lib/studio/understand';

describe('Spec 4 B: understandRequest', () => {
  it('I.1: cosy cafe with menu and opening hours', () => {
    const u = understandRequest(
      'We run a cosy cafe and want a menu and opening hours.',
      null,
      [],
    );
    expect(u.businessType.id).toBe('cafe_restaurant');
    expect(u.businessType.confidence).toBe('high');
    expect(u.moods.map((m) => m.id)).toContain('cosy');
    expect(u.explicitSections.map((s) => s.sectionKey)).toEqual(
      expect.arrayContaining(['menuList', 'openingHours']),
    );
    expect(u.explicitSections.map((s) => s.sectionKey)).not.toContain('shopGrid');
  });

  it('I.2: coffee shop with no blog masks coffee shop and excludes blog', () => {
    const u = understandRequest('We have a coffee shop, no blog.', null, []);
    expect(u.businessType.id).toBe('cafe_restaurant');
    expect(u.explicitSections.map((s) => s.sectionKey)).not.toContain('shopGrid');
    expect(u.excluded.map((e) => e.sectionKey)).toContain('blogList');
  });

  it('I.3: sell handmade candles online and pay by card', () => {
    const u = understandRequest(
      'I sell handmade candles online and want people to pay by card.',
      null,
      [],
    );
    expect(u.businessType.id).toBe('retail_shop');
    expect(u.explicitSections.map((s) => s.sectionKey)).toEqual(
      expect.arrayContaining(['cart', 'checkoutForm', 'orderConfirmation']),
    );
  });

  it('I.4: wedding photographer, elegant, black and gold', () => {
    const u = understandRequest(
      'Portfolio for a wedding photographer, elegant, black and gold.',
      null,
      [],
    );
    expect(u.moods.map((m) => m.id)).toContain('elegant');
    expect(u.explicitColours[0]?.id).toBe('black');
    expect(u.explicitColours[0]?.hex).toBe('#111111');
    expect(u.explicitColours[1]?.id).toBe('gold');
  });

  it('I.5: dental clinic, calm and trustworthy, blue', () => {
    const u = understandRequest(
      'Dental clinic, calm and trustworthy, blue.',
      null,
      [],
    );
    expect(u.businessType.id).toBe('health_clinic');
    expect(u.moods.map((m) => m.id)).toContain('calm');
    expect(u.explicitColours[0]?.hex).toBe('#1565C0');
  });

  it('I.6: generic request with no business words returns other with low confidence', () => {
    const u = understandRequest('We need a website.', null, []);
    expect(u.businessType.id).toBe('other');
    expect(u.businessType.confidence).toBe('low');
    expect(u.businessType.likelyTypes?.length).toBeGreaterThan(0);
  });

  // 15+ additional edge cases
  it('1: coffee shop does not trigger shopGrid', () => {
    const u = understandRequest('A neighbourhood coffee shop.', null, []);
    expect(u.businessType.id).toBe('cafe_restaurant');
    expect(u.explicitSections).toHaveLength(0);
  });

  it('2: business card does not trigger checkout or cart', () => {
    const u = understandRequest('Just like a digital business card.', null, []);
    expect(u.explicitSections.map((s) => s.sectionKey)).not.toContain('cart');
    expect(u.explicitSections.map((s) => s.sectionKey)).not.toContain('checkoutForm');
  });

  it('3: I work as a designer gives portfolio_creative (medium) and no extra sections', () => {
    const u = understandRequest('I work as a designer.', null, []);
    expect(u.businessType.id).toBe('portfolio_creative');
    expect(u.businessType.confidence).toBe('medium');
    expect(u.explicitSections).toHaveLength(0);
  });

  it('4: I have some questions does not trigger faq', () => {
    const u = understandRequest('I have some questions about hosting.', null, []);
    expect(u.explicitSections.map((s) => s.sectionKey)).not.toContain('faq');
  });

  it('5: negated colour is excluded and never in explicitColours', () => {
    const u = understandRequest('A bakery, not red, avoid pink, maybe yellow.', null, []);
    expect(u.businessType.id).toBe('bakery_dessert');
    expect(u.excludedColours.map((c) => c.id)).toEqual(
      expect.arrayContaining(['red', 'pink']),
    );
    expect(u.explicitColours.map((c) => c.id)).toEqual(['yellow']);
  });

  it('6: white and beige are ignored as colour words', () => {
    const u = understandRequest('Clean white and beige studio.', null, []);
    expect(u.explicitColours).toHaveLength(0);
    expect(u.moods.map((m) => m.id)).toContain('clean');
  });

  it('7: green counts as both natural mood and green colour', () => {
    const u = understandRequest('An eco green landscaping service.', null, []);
    expect(u.moods.map((m) => m.id)).toContain('natural');
    expect(u.explicitColours[0]?.id).toBe('green');
    expect(u.explicitColours[0]?.hex).toBe('#2E7D32');
  });

  it('8: food truck and ice cream multi-word masking', () => {
    const u = understandRequest('Our ice cream and food truck business.', null, []);
    expect(u.explicitSections).toHaveLength(0);
  });

  it('9: sign in / sign up triggers loginForm and registerForm', () => {
    const u = understandRequest('Coaching academy with member login.', null, []);
    expect(u.businessType.id).toBe('education_coaching');
    expect(u.explicitSections.map((s) => s.sectionKey)).toEqual(
      expect.arrayContaining(['loginForm', 'registerForm']),
    );
  });

  it('10: nonprofit charity', () => {
    const u = understandRequest('Local charity and nonprofit foundation.', null, []);
    expect(u.businessType.id).toBe('nonprofit_community');
    expect(u.businessType.confidence).toBe('high');
  });

  it('11: plumber and electrician -> home_services_trades high confidence', () => {
    const u = understandRequest('Plumber and electrician repair services.', null, []);
    expect(u.businessType.id).toBe('home_services_trades');
    expect(u.businessType.confidence).toBe('high');
  });

  it('12: hotel with tours -> hospitality_travel', () => {
    const u = understandRequest('Boutique hotel offering guided tours.', null, []);
    expect(u.businessType.id).toBe('hospitality_travel');
  });

  it('13: real estate apartments -> real_estate', () => {
    const u = understandRequest('Real estate agency for city apartments.', null, []);
    expect(u.businessType.id).toBe('real_estate');
  });

  it('14: saas software -> tech_startup', () => {
    const u = understandRequest('SaaS software dashboard for teams.', null, []);
    expect(u.businessType.id).toBe('tech_startup');
    expect(u.businessType.confidence).toBe('high');
  });

  it('15: beauty salon with booking and prices', () => {
    const u = understandRequest(
      'Beauty salon with hair styling, price list, and online booking.',
      null,
      [],
    );
    expect(u.businessType.id).toBe('beauty_salon');
    expect(u.explicitSections.map((s) => s.sectionKey)).toEqual(
      expect.arrayContaining(['pricingTable', 'bookingForm']),
    );
  });

  it('16: quote offsets match original text slice exactly', () => {
    const req = 'We run a cosy cafe in town.';
    const u = understandRequest(req, null, []);
    const q = u.businessType.quote!;
    expect(req.slice(q.start, q.end)).toBe(q.text);
  });
});
