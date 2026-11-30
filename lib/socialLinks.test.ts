import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeSocialLinks, normalizeSocialValue } from './socialLinks.ts';

test('accepts a handle and a full URL for Instagram', () => {
  assert.equal(normalizeSocialValue('instagram', '@alexrivera'), 'https://www.instagram.com/alexrivera');
  assert.equal(normalizeSocialValue('instagram', 'https://instagram.com/alexrivera'), 'https://www.instagram.com/alexrivera');
});

test('rewrites short domains onto the official https host', () => {
  assert.equal(normalizeSocialValue('facebook', 'fb.com/tomadeyemi'), 'https://www.facebook.com/tomadeyemi');
  assert.equal(normalizeSocialValue('x', 'https://twitter.com/lifecircle'), 'https://x.com/lifecircle');
  assert.equal(normalizeSocialValue('youtube', 'youtu.be/abc123'), 'https://www.youtube.com/watch?v=abc123');
  assert.equal(normalizeSocialValue('tiktok', '@studio'), 'https://www.tiktok.com/@studio');
  assert.equal(normalizeSocialValue('linkedin', 'owenclarke'), 'https://www.linkedin.com/in/owenclarke');
});

test('upgrades a website to https and rejects other schemes', () => {
  assert.equal(normalizeSocialValue('website', 'tomadeyemi.co.uk'), 'https://tomadeyemi.co.uk/');
  assert.throws(() => normalizeSocialValue('website', 'javascript:alert(1)'), /https/);
  assert.throws(() => normalizeSocialValue('instagram', 'data:text/html,hi'), /https/);
});

test('rejects a lookalike domain', () => {
  assert.throws(() => normalizeSocialValue('instagram', 'https://instagram.com.evil.test/alex'), /official/);
  assert.throws(() => normalizeSocialValue('youtube', 'https://notyoutube.com/@alex'), /official/);
});

test('drops empty fields and keeps a mixed set', () => {
  assert.deepEqual(normalizeSocialLinks({ instagram: '@alex', facebook: '  ', website: 'https://owenclarke.law' }), {
    instagram: 'https://www.instagram.com/alex',
    website: 'https://owenclarke.law/',
  });
});
