import assert from 'node:assert/strict';
import test from 'node:test';
import {
  authenticationRobots,
  siteMetadata,
} from '../app/lib/site-metadata.ts';

test('site metadata defines a production-ready canonical origin', () => {
  assert.equal(siteMetadata.name, 'Small Business Manager');
  assert.equal(
    siteMetadata.url,
    'https://small-business-manager.vercel.app',
  );
  assert.ok(siteMetadata.description.length > 20);
});

test('authentication pages use private-indexing settings', () => {
  assert.deepEqual(authenticationRobots, {
    index: false,
    follow: false,
  });
});
