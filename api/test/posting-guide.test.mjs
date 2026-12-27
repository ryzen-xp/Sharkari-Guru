import test from 'node:test';
import assert from 'node:assert/strict';
import { draftQualityErrors } from '../dist/posting-guide.js';

export const article = `## Eligibility
Applicants must check the qualifications listed for their selected post in the official recruitment notice. This example exercises the draft structure and is not a real recruitment announcement.

## Application process
1. Read the notice for the relevant post and category.
2. Use the authority's application portal and retain the submitted application receipt.
3. Follow the document instructions in the notice.

## Official links
[Read the official notification](https://example.gov/notice)`;

test('draft quality rejects summaries and editor placeholders', () => {
  assert.ok(draftQualityErrors({bodyMarkdown: 'See official notice.'}).length);
  assert.ok(draftQualityErrors({bodyMarkdown: article + '\nVerify every date before publishing.'}).length);
  assert.deepEqual(draftQualityErrors({bodyMarkdown: article}), []);
  assert.ok(draftQualityErrors({bodyMarkdown: article.replace('[Read the official notification](https://example.gov/notice)', '')}).length);
});
