import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { argument, assertReviewedFix } from '../scripts/check-plates-keyboard-browser.mjs';

test('browser check rejects the pre-review global-keyboard version rather than claiming a pass', () => {
  assert.throws(()=>assertReviewedFix('<main id="stage"></main><script>window.addEventListener("keydown",fn)</script>'),/prerequisite absent/);
  assert.doesNotThrow(()=>assertReviewedFix('<p id="plate-controls"></p><script>stage.addEventListener("keydown",fn)</script>'));
});
test('browser checker arguments have explicit portable defaults and opt-in target paths', () => {
  assert.equal(argument('public-dir','public',[]),'public');
  assert.equal(argument('public-dir','public',['--public-dir=review/public']),'review/public');
});
test('browser check cannot serve the root repository or silently download browsers', () => {
  const source=readFileSync(new URL('../scripts/check-plates-keyboard-browser.mjs',import.meta.url),'utf8');
  assert.match(source,/listen\(0,'127\.0\.0\.1'/);
  assert.match(source,/startsWith\('\/plates\/'\)/);
  assert.match(source,/Existing Chromium not found/);
  assert.doesNotMatch(source,/(?:npx|npm install|git lfs pull|publish_pages)/);
});
