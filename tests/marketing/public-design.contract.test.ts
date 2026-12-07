import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../../', import.meta.url);

async function load(path: string): Promise<string> {
  return readFile(new URL(path, root), 'utf8');
}

function withoutComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

test('public cards use the dashboard ink card tokens', async () => {
  const tokens = await load('app/styles/tokens.css');
  assert.match(tokens, /--marketing-ink:\s*#0f172a;/);
  assert.match(tokens, /--marketing-card-border:\s*#ffffff25;/);
  assert.match(tokens, /--marketing-card-radius:\s*26px;/);
  assert.match(tokens, /--marketing-card-shadow:\s*none;/);

  const cards = withoutComments(await load('app/styles/marketing-cards.css'));
  assert.match(cards, /\.public-card,[\s\S]*?\.feature-card[\s\S]*?background: var\(--marketing-card-bg\) !important;/);
});

test('hero headline is solid text, without a gradient', async () => {
  // Titular del héroe en texto liso: «Mueve dinero … con velocidad, control … y confianza»,
  // con píldoras decorativas incrustadas (aria-hidden) entre las palabras.
  const landing = await load('components/marketing/landing-page.tsx');
  assert.match(landing, /<h1>\s*Mueve dinero [\s\S]*?con velocidad,[\s\S]*?control [\s\S]*? y confianza\s*<\/h1>/);

  const sections = withoutComments(await load('app/styles/landing-sections.css'));
  assert.doesNotMatch(sections, /background-clip:\s*text/);

  const css = withoutComments(await load('app/styles/landing.css'));
  assert.doesNotMatch(css, /background-clip:\s*text/);
});

test('public pages share the plain dashboard background', async () => {
  const globals = await load('app/globals.css');
  assert.match(globals, /\.landing-root, \.info-page, \.legal-page, \.documentation-page \{\s*background-color: var\(--background\);\s*background-image: none;/);
});

test('documentation follows the theme instead of forcing dark mode', async () => {
  const docs = await load('components/documentation/api-documentation.tsx');
  assert.doesNotMatch(docs, /documentation-page dark/);
  assert.match(docs, /public-card/);
});

test('scroll reveals respect reduced motion and never hide on-screen content', async () => {
  const source = await load('components/marketing/motion-elements.tsx');
  assert.match(source, /useReducedMotion\(\)/);
  assert.match(source, /getBoundingClientRect\(\)\.top > window\.innerHeight/);

  const landing = await load('components/marketing/landing-page.tsx');
  assert.match(landing, /<MotionConfig reducedMotion="user">/);

  const css = await load('app/styles/landing.css');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.public-enter \{ animation: none; \} \}/);
});

test('interactive landing cards get the pointer spotlight without changing the card surface', async () => {
  const effects = await load('components/marketing/card-effects.tsx');
  assert.match(effects, /export function Spotlight/);
  assert.match(effects, /pointerType === 'touch'/);
  assert.match(effects, /requestAnimationFrame/);

  const landing = await load('components/marketing/landing-page.tsx');
  assert.match(landing, /<Spotlight asChild>\s*<Link href=\{role\.href\} className="role-card">/);
  assert.match(landing, /<Spotlight asChild>\s*<article className="trust-card">/);

  const cards = withoutComments(await load('app/styles/marketing-cards.css'));
  assert.match(cards, /@media \(hover: hover\) and \(pointer: fine\)[\s\S]*?\.spotlight:is\(:hover, :focus-within\) > \.spotlight-light/);
  assert.match(cards, /\.spotlight-light[\s\S]*?pointer-events: none;/);
});

test('the CTA tray carries a border beam that stops with reduced motion', async () => {
  const effects = await load('components/marketing/card-effects.tsx');
  assert.match(effects, /export function BorderBeam/);
  assert.doesNotMatch(effects, /document\.createElement\('style'\)/);

  const landing = await load('components/marketing/landing-page.tsx');
  assert.match(landing, /<section className="cta-section">\s*<BorderBeam \/>/);

  const cards = withoutComments(await load('app/styles/marketing-cards.css'));
  assert.match(cards, /@property --beam-angle/);
  assert.match(cards, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.border-beam \{ display: none; \}/);
});
