import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateIndianRitu, getMealTimeFromHour } from '../src/lib/ritu';
import { hashPassword, verifyPassword, parseCookies } from '../src/lib/auth';
import {
  extractJsonFromGeminiText,
  sanitizeDiagnostic,
  analyzeFoodImageWithVision
} from '../src/lib/vision';
import type { Env } from '../src/types';

describe('Ritu Seasonal Engine', () => {
  it('maps Indian calendar dates across all 6 Ayurvedic seasons', () => {
    assert.equal(calculateIndianRitu(1, 15).season, 'shishira');
    assert.equal(calculateIndianRitu(3, 14).season, 'shishira');
    assert.equal(calculateIndianRitu(3, 15).season, 'vasanta');
    assert.equal(calculateIndianRitu(5, 14).season, 'vasanta');
    assert.equal(calculateIndianRitu(5, 15).season, 'grishma');
    assert.equal(calculateIndianRitu(7, 14).season, 'grishma');
    assert.equal(calculateIndianRitu(7, 15).season, 'varsha');
    assert.equal(calculateIndianRitu(9, 14).season, 'varsha');
    assert.equal(calculateIndianRitu(9, 15).season, 'sharad');
    assert.equal(calculateIndianRitu(11, 14).season, 'sharad');
    assert.equal(calculateIndianRitu(11, 15).season, 'hemanta');
    assert.equal(calculateIndianRitu(1, 14).season, 'hemanta');

    assert.equal(calculateIndianRitu(6, 1).favored_virya, 'sheeta');
    assert.equal(calculateIndianRitu(12, 1).favored_virya, 'ushna');
  });

  it('detects meal time windows accurately by hour', () => {
    assert.equal(getMealTimeFromHour(5), 'morning');
    assert.equal(getMealTimeFromHour(10), 'morning');
    assert.equal(getMealTimeFromHour(11), 'afternoon');
    assert.equal(getMealTimeFromHour(15), 'afternoon');
    assert.equal(getMealTimeFromHour(16), 'evening');
    assert.equal(getMealTimeFromHour(18), 'evening');
    assert.equal(getMealTimeFromHour(19), 'dinner');
    assert.equal(getMealTimeFromHour(2), 'dinner');
  });
});

describe('PBKDF2-SHA256 Auth & Cookie Helpers', () => {
  it('generates unique random salts and verifies passwords with constant-time check', async () => {
    const hashA = await hashPassword('AyurScan@2026');
    const hashB = await hashPassword('AyurScan@2026');

    assert.notEqual(hashA, hashB);
    assert.match(hashA, /^[0-9a-f]{32}:[0-9a-f]{64}$/);

    assert.equal(await verifyPassword('AyurScan@2026', hashA), true);
    assert.equal(await verifyPassword('WrongPassword', hashA), false);
    assert.equal(await verifyPassword('AyurScan@2026', ''), false);
    assert.equal(await verifyPassword('AyurScan@2026', 'malformed-hash'), false);
    assert.equal(await verifyPassword('AyurScan@2026', 'aa:bb:cc'), false);
  });

  it('parses cookie headers safely including encoded values', () => {
    assert.deepEqual(parseCookies(null), {});
    assert.deepEqual(parseCookies('ayur_session=tok123; ayur_guest_id=guest%5F42'), {
      ayur_session: 'tok123',
      ayur_guest_id: 'guest_42'
    });
  });
});

describe('Vision JSON Parser, Diagnostic Redaction & Fallback', () => {
  it('strips markdown fences and parses Gemini JSON responses', () => {
    const fenced = '```json\n{"detected_cooking_style":"home","items":[{"name":"Kiwi","quantity":1}]}\n```';
    const parsedFenced = extractJsonFromGeminiText(fenced);
    assert.equal(parsedFenced.detected_cooking_style, 'home');
    assert.equal(parsedFenced.items[0].name, 'Kiwi');

    const withProse = 'Here is the analysis:\n{"label_audit":{"product_name":"Chai","calories_per_serving":85}}\nThanks!';
    const parsedProse = extractJsonFromGeminiText(withProse);
    assert.equal(parsedProse.label_audit.product_name, 'Chai');

    assert.throws(() => extractJsonFromGeminiText('not valid json'), /Malformed JSON/);
  });

  it('redacts accidental API keys and query parameters from diagnostics', () => {
    const googlePrefix = ['AIza', 'Sy'].join('');
    const fakeKey = `${googlePrefix}DemoFakeKeyForUnitTestOnly12345`;
    const withQueryParam = sanitizeDiagnostic(
      `POST https://generativelanguage.googleapis.com/v1beta/models/gemini:generateContent?key=${fakeKey} failed`,
      fakeKey
    );
    assert.ok(!withQueryParam.includes(fakeKey));
    assert.ok(!withQueryParam.includes(googlePrefix));
    assert.ok(withQueryParam.includes('key=[REDACTED]'));

    // Also redacts AIza-prefixed tokens even if explicit apiKey argument is omitted
    const withoutArg = sanitizeDiagnostic(`Upstream rejected ${fakeKey} due to quota`);
    assert.ok(!withoutArg.includes(fakeKey));
    assert.ok(!withoutArg.includes(googlePrefix));
    assert.ok(withoutArg.includes('[REDACTED]'));
  });

  it('returns deterministic demo fallback without network calls when GEMINI_API_KEY is absent', async () => {
    const noKeyEnv = {} as Env;
    const plateRes = await analyzeFoodImageWithVision(noKeyEnv, new Uint8Array([1, 2, 3]), 'image/jpeg', {
      scanMode: 'plate',
      hint: 'kiwi'
    });
    assert.equal(plateRes.vision_mode, 'demo_fallback');
    assert.equal(plateRes.requires_api_key_for_live_ai, true);
    assert.equal(plateRes.items[0].name, 'Kiwi');

    const labelRes = await analyzeFoodImageWithVision(noKeyEnv, new Uint8Array([1, 2, 3]), 'image/jpeg', {
      scanMode: 'label',
      hint: 'Masala Chips'
    });
    assert.equal(labelRes.vision_mode, 'demo_fallback');
    assert.equal(labelRes.scan_mode, 'label');
    assert.equal(labelRes.label_audit?.guna_classification, 'tamasic');
  });
});
