import test from 'node:test';
import assert from 'node:assert/strict';
import {
  float32ToBase64Pcm16,
  base64Pcm16ToFloat32,
  computeRmsLevel,
  makeTtsCacheKey,
} from './audioPcm';

test('PCM16 base64 round-trips accurately within quantization tolerance', () => {
  const input = new Float32Array([0, 0.5, -0.5, 0.99, -0.99]);
  const b64 = float32ToBase64Pcm16(input);
  const decoded = base64Pcm16ToFloat32(b64);

  assert.equal(decoded.length, input.length);
  for (let i = 0; i < input.length; i++) {
    assert.ok(Math.abs(decoded[i] - input[i]) < 0.001, `Mismatch at ${i}: ${decoded[i]} vs ${input[i]}`);
  }
});

test('RMS level returns 0 for silence and positive bounded value for signal', () => {
  assert.equal(computeRmsLevel(new Float32Array([0, 0, 0, 0])), 0);
  const loud = computeRmsLevel(new Float32Array([0.8, -0.8, 0.8, -0.8]));
  assert.ok(loud > 0.5 && loud <= 1);
});

test('TTS cache key changes when voice, language, or text changes', () => {
  const a = makeTtsCacheKey('Hello world', 'Kore', 'bn-en');
  const b = makeTtsCacheKey('Hello world', 'Puck', 'bn-en');
  const c = makeTtsCacheKey('Hello world', 'Kore', 'en');
  const d = makeTtsCacheKey('Hello world!', 'Kore', 'bn-en');
  assert.notEqual(a, b);
  assert.notEqual(a, c);
  assert.notEqual(a, d);
});
