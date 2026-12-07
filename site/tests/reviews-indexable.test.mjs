// /reviews/ is noindex + out of the sitemap while no review exists, and indexable once one does.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hasPublishedReview, reviewsIndexable } from '../src/lib/reviews-indexable.mjs';

test('no review files and no scored lodge: not indexable', () => {
  assert.equal(hasPublishedReview({ reviewFiles: [], lodges: [{ tim_score: null, tim_visited: false }] }), false);
  assert.equal(hasPublishedReview(), false);
});
test('a lodge with a score but no visit does not count', () => {
  assert.equal(hasPublishedReview({ lodges: [{ tim_score: 88, tim_visited: false }] }), false);
});
test('a review markdown file makes it indexable', () => {
  assert.equal(hasPublishedReview({ reviewFiles: ['some-lodge.md'] }), true);
});
test('a visited, scored lodge makes it indexable', () => {
  assert.equal(hasPublishedReview({ lodges: [{ tim_score: 91, tim_visited: true }] }), true);
});
test('the real repo today: not indexable', () => {
  assert.equal(reviewsIndexable(path.join(path.dirname(new URL(import.meta.url).pathname), '..')), false);
});
test('missing folders and files are treated as no reviews', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rvi-'));
  assert.equal(reviewsIndexable(path.join(tmp, 'site')), false);
  fs.mkdirSync(path.join(tmp, 'site', 'src', 'content', 'reviews'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'site', 'src', 'content', 'reviews', 'x.md'), '---\n---\n');
  assert.equal(reviewsIndexable(path.join(tmp, 'site')), true);
  fs.rmSync(tmp, { recursive: true, force: true });
});
test('wiring: sitemap filter and reviews page both use the rule', () => {
  const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  assert.match(fs.readFileSync(path.join(root, 'astro.config.mjs'), 'utf8'), /reviewsIndexable/);
  assert.match(fs.readFileSync(path.join(root, 'src/pages/reviews/index.astro'), 'utf8'), /noindex,follow/);
});
