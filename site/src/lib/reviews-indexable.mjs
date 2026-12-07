// /reviews/ is an intentional "In Progress" placeholder until the first review exists.
// While no review is published it carries noindex,follow and stays out of the sitemap;
// it flips to indexable by itself the moment a review page or a scored, visited lodge exists.
// Used by astro.config.mjs (sitemap filter) and pages/reviews/index.astro (robots meta).
import fs from 'node:fs';
import path from 'node:path';

// Pure rule. reviewFiles: names in src/content/reviews. lodges: data/lodges/lodges.json "lodges" array.
export function hasPublishedReview({ reviewFiles = [], lodges = [] } = {}) {
  const pages = reviewFiles.some((f) => /\.mdx?$/.test(f));
  const scored = lodges.some((l) => l && l.tim_visited === true && typeof l.tim_score === 'number');
  return pages || scored;
}

// Reads the real sources. siteRoot = the site/ directory (the build runs from there).
export function reviewsIndexable(siteRoot = process.cwd()) {
  let reviewFiles = [];
  let lodges = [];
  try { reviewFiles = fs.readdirSync(path.join(siteRoot, 'src', 'content', 'reviews')); } catch { /* no folder = no reviews */ }
  try { lodges = JSON.parse(fs.readFileSync(path.join(siteRoot, '..', 'data', 'lodges', 'lodges.json'), 'utf8')).lodges ?? []; } catch { /* unreadable = treat as none */ }
  return hasPublishedReview({ reviewFiles, lodges });
}
