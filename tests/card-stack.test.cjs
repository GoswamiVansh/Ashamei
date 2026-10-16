const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('../client/node_modules/typescript');
const scope = { exports: {} };
vm.runInNewContext(ts.transpileModule(fs.readFileSync('client/src/utils/cardStack.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText, { exports: scope.exports });
const { getCardStackGeometry: geometry, getCardStackDepth: depth, getCardStackProgress: progress, getCardStackTailSpace: tailSpace } = scope.exports;

test('STACK-01: every pinned card keeps its full bottom and CTA inside desktop and mobile viewports', () => {
  for (const [heights, viewport, header, gap, peek] of [
    [[490, 530, 520, 510, 500], 900, 72, 104, 12],
    [[490, 530, 520, 510, 500], 720, 72, 104, 12],
    [[740, 790, 760, 810, 770], 844, 56, 72, 8],
    [[830, 890, 850, 910, 870], 568, 56, 72, 8],
  ]) {
    const result = geometry(heights, viewport, header, gap, peek);
    assert.ok(result.pinTop <= header + 24);
    let naturalTop = 0;
    heights.forEach((height, index) => {
      assert.equal(result.offsets[index], naturalTop, 'Natural card placement does not depend on sticky movement');
      naturalTop += height + gap;
      const pinTop = result.pinTop + index * peek;
      assert.ok(pinTop + height <= viewport - 28, 'The CTA must fit without an inner scrollbar');
      if (height > viewport) assert.ok(pinTop < 0, 'Tall cards scroll through before pinning, rather than cutting off their bottom');
    });
  }
});

test('STACK-02: each arriving card progressively pushes earlier cards back without overshoot or reversal', () => {
  for (const viewport of [568, 844, 900]) {
    const result = geometry([640, 680, 650, 700, 670], viewport, 64, 80, 10);
    for (let index = 0; index < result.heights.length; index++) {
      assert.equal(depth(index, -1000, result), 0);
      assert.equal(depth(index, 100000, result), result.heights.length - index - 1);
      let previous = 0;
      const samples = [];
      for (let scroll = 0; scroll <= 5000; scroll += 2) {
        const value = depth(index, scroll, result);
        assert.ok(value >= previous && value <= result.heights.length - index - 1);
        assert.ok(value - previous < 0.02, 'Depth changes continuously during small scroll steps');
        samples.push(value);
        previous = value;
      }
      for (let sample = samples.length - 1; sample >= 0; sample--) {
        assert.equal(depth(index, sample * 2, result), samples[sample], 'Reverse scrolling exactly restores the earlier card scale');
      }
    }
  }
});

test('STACK-03: the incoming card fully covers one layer only at its own measured pin position', () => {
  const result = geometry([530, 540, 520], 844, 64, 80, 12);
  for (let index = 0; index < result.heights.length - 1; index++) {
    const nextPin = result.offsets[index + 1] - (result.pinTop + (index + 1) * result.peek);
    assert.equal(depth(index, nextPin, result), 1);
    assert.ok(depth(index, nextPin - 100, result) < 1);
  }
  assert.equal(depth(0, 0, geometry([], 0, 0, 0, 0)), 0);
  assert.equal(depth(0, 10000, geometry([600], 844, 64, 80, 12)), 0, 'A single card never shrinks');
});

test('STACK-04: rail markers match individual card pins, including unequal heights and tall mobile cards', () => {
  for (const [heights, viewport, header, gap, peek] of [
    [[430, 620, 490, 570, 450], 900, 72, 104, 12],
    [[820, 960, 890, 1010, 870], 568, 56, 72, 8],
  ]) {
    const result = geometry(heights, viewport, header, gap, peek);
    const pins = result.offsets.map((offset, index) => offset - result.pinTop - index * peek);
    pins.forEach((pin, index) => {
      assert.equal(progress(pin, result), index / (heights.length - 1), 'A marker reaches its card only at that card\'s actual pin');
      if (index > 0) {
        const midway = (pins[index - 1] + pin) / 2;
        assert.equal(progress(midway, result), (index - 0.5) / (heights.length - 1), 'Unequal-height segments move at their own measured pace');
      }
    });
    assert.equal(progress(pins[0] - viewport, result), 0, 'The rail is empty before the first card pins');
    assert.equal(progress(pins.at(-1) + viewport, result), 1, 'The rail remains full after the last card pins');
  }
});

test('STACK-05: progress remains continuous, bounded and exactly reversible through the entire stack', () => {
  for (const viewport of [568, 844, 1080]) {
    const result = geometry([500, 810, 590, 940, 650], viewport, 64, 80, 10);
    const samples = [];
    let previous = 0;
    for (let position = -1200; position <= 6000; position += 2) {
      const value = progress(position, result);
      assert.ok(value >= 0 && value <= 1 && value >= previous);
      assert.ok(value - previous < 0.002, 'Small scroll steps cannot jump between markers');
      samples.push({ position, value });
      previous = value;
    }
    for (const sample of samples.reverse()) {
      assert.equal(progress(sample.position, result), sample.value, 'Scrolling upward restores the same position without hysteresis');
    }
  }
});

test('STACK-06: empty and single-card sections do not create a false progress journey', () => {
  for (const result of [geometry([], 844, 64, 80, 12), geometry([600], 844, 64, 80, 12)]) {
    for (const position of [-1000, 0, 500, 100000]) assert.equal(progress(position, result), 0);
  }
});

test('STACK-07: a taller sidebar stays pinned until the final card arrives and throughout its hold distance', () => {
  const result = geometry([520, 540, 500, 560, 480], 900, 72, 104, 12);
  const sidebarHeight = 690;
  const sidebarTop = 96;
  const last = result.heights.length - 1;
  const finalPin = result.offsets[last] - result.pinTop - last * result.peek;
  for (const hold of [0, 120, 320]) {
    const tail = tailSpace(result, sidebarHeight, sidebarTop, hold);
    const parentBottom = result.offsets[last] + result.heights[last] + tail - finalPin - hold;
    assert.equal(parentBottom, sidebarTop + sidebarHeight, 'The sidebar reaches its boundary only after the final pin and requested hold');
    assert.ok(tail >= 12 + hold);
    assert.ok(parentBottom - 1 < sidebarTop + sidebarHeight, 'The sidebar-required space is minimal');
  }
});

test('STACK-08: taller final cards and mobile layouts need only the minimum tail plus shared hold', () => {
  const desktop = geometry([500, 520, 690], 900, 72, 104, 12);
  assert.equal(tailSpace(desktop, 520, 96), 12, 'A taller final card already supports the desktop sidebar');
  assert.equal(tailSpace(desktop, 520, 96, 120), 132);

  const mobile = geometry([830, 890, 850, 910, 870], 568, 56, 72, 8);
  assert.ok(mobile.pinTop < 0);
  for (const hold of [0, 80, 220]) {
    assert.equal(tailSpace(mobile, 0, 84, hold), 12 + hold, 'No desktop sidebar space is reserved on mobile');
    const last = mobile.heights.length - 1;
    const lastPin = mobile.offsets[last] - mobile.pinTop - last * mobile.peek;
    const parentBottom = mobile.offsets[last] + mobile.heights[last] + tailSpace(mobile, 0, 84, hold) - lastPin - hold;
    assert.ok(parentBottom >= mobile.pinTop + last * mobile.peek + mobile.heights[last], 'The final mobile card remains pinned for the entire hold');
  }
});

test('STACK-09: empty stacks have no artificial hold journey and negative hold distances cannot reduce required space', () => {
  assert.equal(tailSpace(geometry([], 844, 64, 80, 12), 700, 88, 300), 12);
  const result = geometry([500], 844, 64, 80, 12);
  assert.equal(tailSpace(result, 700, 88, -100), tailSpace(result, 700, 88));
  assert.equal(tailSpace(result, 0, 88, -100), 12);
});

test('STACK-10: a final grid spacer holds the last card while outer deck space keeps the sidebar pinned until card release', () => {
  for (const { heights, viewport, header, gap, peek, sidebarHeight, sidebarTop, hold } of [
    { heights: [520, 540, 500, 560, 480], viewport: 900, header: 72, gap: 104, peek: 12, sidebarHeight: 690, sidebarTop: 96, hold: 180 },
    { heights: [520, 540, 500, 560, 650], viewport: 900, header: 72, gap: 104, peek: 12, sidebarHeight: 430, sidebarTop: 96, hold: 320 },
    { heights: [830, 890, 850, 910, 870], viewport: 568, header: 56, gap: 72, peek: 8, sidebarHeight: 0, sidebarTop: 84, hold: 100 },
    { heights: [500, 540, 480], viewport: 844, header: 64, gap: 80, peek: 12, sidebarHeight: 650, sidebarTop: 88, hold: 0 },
  ]) {
    const result = geometry(heights, viewport, header, gap, peek);
    const last = heights.length - 1;
    const lastPinTop = result.pinTop + last * peek;
    const finalPin = result.offsets[last] - lastPinTop;
    const stackTail = tailSpace(result, 0, 0, hold);
    const outerDeckTail = tailSpace(result, sidebarHeight, sidebarTop, 0);
    // The actual spacer is a grid row: its preceding gap also belongs to the
    // sticky content box, even when the requested tail is smaller than the gap.
    const spacerHeight = Math.max(0, stackTail - gap);
    const actualStackTail = gap + spacerHeight;
    const stackBottom = result.offsets[last] + heights[last] + actualStackTail;
    const deckBottom = stackBottom + outerDeckTail;
    const cardRelease = finalPin + actualStackTail;
    assert.ok(cardRelease >= finalPin + hold, 'The final card has the complete requested hold distance');

    for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
      const position = finalPin + actualStackTail * fraction;
      const renderedCardTop = Math.min(lastPinTop, stackBottom - position - heights[last]);
      assert.equal(renderedCardTop, lastPinTop, 'The final card stays at its pin throughout the hold');
      if (sidebarHeight > 0) {
        const renderedSidebarTop = Math.min(sidebarTop, deckBottom - position - sidebarHeight);
        assert.equal(renderedSidebarTop, sidebarTop, 'The sidebar stays pinned through the final card release');
      }
    }

    assert.equal(stackBottom - (cardRelease + 1) - heights[last], lastPinTop - 1, 'Only scrolling beyond the content spacer releases the card');
    if (sidebarHeight > 0) {
      const sidebarRelease = deckBottom - sidebarTop - sidebarHeight;
      assert.ok(sidebarRelease >= cardRelease, 'The sidebar cannot release before the last card');
    }
  }
});
