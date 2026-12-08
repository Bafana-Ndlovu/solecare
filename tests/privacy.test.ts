// The public Privacy Notice (public/privacy.html, served at /privacy.html) covers PRD 12.4
import { readFileSync } from 'fs';
import { join } from 'path';

const html = readFileSync(join(__dirname, '..', 'public', 'privacy.html'), 'utf8');

test('has a real contact email (no placeholder left)', () => {
  expect(html).not.toContain('__CONTACT_EMAIL__');
  expect(html).toMatch(/mailto:[^"@\s]+@[^"\s]+\.[a-z]{2,}"/i);
});

test('names the storage country, because it is outside South Africa (PRD 12.4)', () => {
  expect(html).toMatch(/London, United Kingdom/);
  expect(html).toMatch(/outside South Africa/);
});

test('names the third parties that receive data', () => {
  for (const name of ['Supabase', 'Vercel', 'Photon', 'komoot']) expect(html).toContain(name);
});

test('explains deletion, retention and the under-18 rule', () => {
  expect(html).toContain('Profile &rarr; Delete account');
  expect(html).toContain('90 days after delivery');
  expect(html).toContain('5 years');
  expect(html).toContain('18 or older');
});
