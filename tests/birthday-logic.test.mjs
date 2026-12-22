import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL_FRAMES,
  YOUTUBE_TRACK_ID,
  HERO_CAPTIONS,
  EDITORIAL_PREFACE,
  EDITORIAL_PASSAGES,
  computeHeroFrameIndex,
  createWishState,
  blowOutCandle,
  relightCandle,
} from '../js/birthday-logic.js';

test('youtube track points to Swing Lynn instrumental', () => {
  assert.equal(YOUTUBE_TRACK_ID, 'hVibg9iI5jI');
});

test('editorial chapters carry heartfelt philosophical themes for Afeeza without legacy names or photos', () => {
  const serialized = JSON.stringify({ HERO_CAPTIONS, EDITORIAL_PREFACE, EDITORIAL_PASSAGES }).toLowerCase();
  assert.equal(serialized.includes('vidi'), false);
  assert.equal(serialized.includes('zeeshan'), false);
  assert.equal(serialized.includes('.jpeg'), false);
  assert.equal(serialized.includes('afeeza'), true);
  assert.equal(serialized.includes('last breath'), true);
  assert.equal(serialized.includes('marrying'), true);
  assert.equal(serialized.includes('nobody can ever take your place'), true);
  assert.equal(serialized.includes('christmas'), true);
});

test('computeHeroFrameIndex clamps scroll progress between 1 and TOTAL_FRAMES', () => {
  assert.equal(computeHeroFrameIndex(-0.5), 1);
  assert.equal(computeHeroFrameIndex(0), 1);
  assert.equal(computeHeroFrameIndex(1), TOTAL_FRAMES);
  assert.equal(computeHeroFrameIndex(1.5), TOTAL_FRAMES);
  assert.equal(computeHeroFrameIndex(Number.NaN), 1);
});

test('candle wish state transitions cleanly between lit and blown out', () => {
  const initial = createWishState(true);
  assert.equal(initial.candleLit, true);
  assert.equal(initial.wishesMadeCount, 0);

  const blown = blowOutCandle(initial);
  assert.equal(blown.candleLit, false);
  assert.equal(blown.wishesMadeCount, 1);

  const relit = relightCandle(blown);
  assert.equal(relit.candleLit, true);
  assert.equal(relit.wishesMadeCount, 1);
});
