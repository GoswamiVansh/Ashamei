const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('../client/node_modules/typescript');

// Mount the real component with deterministic hook and Motion adapters. The
// animation clock is advanced explicitly so interruption behavior is tested
// without relying on wall-clock sleeps or browser frame scheduling.
function mount({ sectionHeight = 720, viewportHeight = 720, viewportWidth = 1280, journey = 0, reducedMotion = false } = {}) {
  const slots = [], pending = [], animations = [], derivedCleanups = [], elements = new Map();
  let cursor = 0, tree, collecting, scroll, frameId = 0;
  let props = { swiperRef: { current: null }, swiperReady: 0, count: 7, activeIndex: 0, reducedMotion, onTransformingChange() {} };
  const value = initial => {
    let current = initial;
    const listeners = new Set(), writes = [];
    return {
      writes,
      get() { collecting?.add(this); return current; },
      set(next) {
        writes.push(next);
        if (Object.is(next, current)) return;
        current = next;
        [...listeners].forEach(fn => fn(next));
      },
      on(name, fn) { assert.equal(name, 'change'); listeners.add(fn); return () => listeners.delete(fn); },
    };
  };
  const hooks = {
    useRef(initial) { return slots[cursor++] ||= { current: initial }; },
    useEffect(fn, deps) {
      const id = cursor++, old = slots[id];
      if (!old || deps.some((item, index) => !Object.is(item, old.deps[index]))) {
        slots[id] = { deps };
        pending.push(() => { old?.cleanup?.(); slots[id].cleanup = fn(); });
      }
    },
  };
  const motion = {
    motion: new Proxy({}, { get: (_, tag) => tag }),
    useMotionValue(initial) {
      const ref = hooks.useRef(null);
      return ref.current ||= value(initial);
    },
    useScroll() { scroll = motion.useMotionValue(journey); return { scrollYProgress: scroll }; },
    useTransform(input, transform, output) {
      const compute = typeof input === 'function' ? input : typeof transform === 'function' ? () => transform(input.get()) : () => {
        const current = input.get();
        let index = transform.findIndex((point, i) => i > 0 && current <= point);
        if (index < 0) index = transform.length - 1;
        const fraction = Math.max(0, Math.min(1, (current - transform[index - 1]) / (transform[index] - transform[index - 1])));
        return output[index - 1] + (output[index] - output[index - 1]) * fraction;
      };
      const ref = hooks.useRef(null);
      if (!ref.current) {
        const dependencies = new Set(), previous = collecting;
        collecting = dependencies;
        const initial = compute();
        collecting = previous;
        const state = { value: value(initial), compute };
        dependencies.forEach(dependency => derivedCleanups.push(dependency.on('change', () => state.value.set(state.compute()))));
        ref.current = state;
      }
      ref.current.compute = compute;
      ref.current.value.set(compute());
      return ref.current.value;
    },
    useMotionValueEvent(source, event, fn) { hooks.useEffect(() => source.on(event, fn), [source, event, fn]); },
    animate(source, target, options) {
      const record = { source, from: source.get(), target, options, stopped: false };
      record.stop = () => { record.stopped = true; };
      record.advance = fraction => {
        assert.equal(record.stopped, false, 'A cancelled clock cannot keep updating the portrait layout');
        source.set(record.from + (target - record.from) * fraction);
      };
      record.finish = () => { record.advance(1); options.onComplete?.(); };
      animations.push(record);
      return record;
    },
  };
  const jsx = (type, props) => ({ type, props: props || {} });
  function compile(file, imports) {
    const module = { exports: {} };
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(compiled, {
      module, exports: module.exports, require: imports,
      window: { innerHeight: viewportHeight, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: viewportWidth >= 1024 && viewportHeight >= 640, addEventListener() {}, removeEventListener() {} }) },
      ResizeObserver: class { observe() {} disconnect() {} },
      requestAnimationFrame: () => ++frameId, cancelAnimationFrame() {}, setTimeout: () => 1, clearTimeout() {},
    });
    return module.exports;
  }
  const helpers = compile('client/src/utils/reelsLayout.ts');
  const Component = compile('client/src/components/ReelsEntranceLayout.tsx', name => {
    if (name === 'react') return hooks;
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    if (name === 'framer-motion') return motion;
    if (name === '../utils/reelsLayout') return helpers;
    if (name.endsWith('.css')) return {};
    throw new Error(`Unexpected component dependency: ${name}`);
  }).default;
  const nodes = () => {
    const result = [];
    const visit = node => {
      if (Array.isArray(node)) node.forEach(visit);
      else if (node?.props) { result.push(node); visit(node.props.children); }
    };
    visit(tree);
    return result;
  };
  const render = () => {
    cursor = 0;
    tree = Component(props);
    for (const node of nodes()) {
      if (!node.props.ref) continue;
      const key = node.props.ref;
      const className = node.props.className || '';
      if (!elements.has(key)) elements.set(key, {
        clientWidth: Math.min(1130, viewportWidth - 48),
        clientHeight: className.startsWith('reels-entrance-region') ? sectionHeight : 608,
        offsetWidth: ({ Stories: 190, 'That Create': 310, Change: 210 })[node.props.children] || Math.min(1130, viewportWidth - 48),
        dataset: {}, style: { setProperty() {} },
      });
      node.props.ref.current = elements.get(key);
    }
    pending.splice(0).forEach(effect => effect());
  };
  render();
  return {
    animations,
    get tree() { return tree; },
    get progress() { return nodes().find(node => node.props.className === 'reels-frame').props.style['--reels-progress'].get(); },
    visibleFraction(fraction, from = 'above') {
      const depth = Math.min(sectionHeight, viewportHeight) * fraction;
      const top = from === 'above' ? viewportHeight - depth : depth - sectionHeight;
      scroll.set((viewportHeight - top) / (sectionHeight + viewportHeight));
    },
    setReducedMotion(next) { props = { ...props, reducedMotion: next }; render(); },
    unmount() { slots.forEach(slot => slot?.cleanup?.()); derivedCleanups.forEach(cleanup => cleanup()); },
  };
}

test('REELS-CLOCK-01: arrivals wait until the section is in view and keep the same clock in either direction', () => {
  for (const [sectionHeight, viewportHeight, viewportWidth] of [[720,720,1280], [1200,640,1280], [920,844,390], [860,568,320]]) {
    const records = [];
    for (const from of ['above','below']) {
      const h = mount({ sectionHeight, viewportHeight, viewportWidth, journey: from === 'above' ? 0 : 1 });
      for (const fraction of [0.16,0.25,0.5,0.8,0.899]) h.visibleFraction(fraction, from);
      assert.equal(h.animations.length, 0, 'The opening composition is retained until ninety percent of the available section is visible');
      assert.equal(h.progress, 0, 'A slow approach cannot spend the entrance animation before the visitor reaches the section');
      h.visibleFraction(0.901, from);
      assert.equal(h.animations.length, 1, 'Either edge starts the animation once the visitor reaches the section');
      const clock = h.animations[0];
      assert.equal(clock.from, 0); assert.equal(clock.target, 1);
      assert.equal(clock.options.duration, 2.8);
      assert.equal(clock.options.delay ?? 0, 0, 'There is no extra arrival delay');
      assert.deepEqual(Array.from(clock.options.ease), [0.22,1,0.36,1]);
      for (const fraction of [0.91,0.9,0.899,0.8,0.5]) h.visibleFraction(fraction, from);
      assert.equal(h.animations.length, 1, 'Visibility changes do not restart the active arrival');
      clock.advance(0.4);
      assert.equal(h.progress, 0.4, 'The animation clock alone drives rendered progress');
      h.visibleFraction(0.11, from);
      assert.equal(h.progress, 0.4, 'A slow scroll cannot hold the animation at a visibility multiplier');
      clock.finish();
      assert.equal(h.progress, 1);
      records.push({ duration: clock.options.duration, ease: Array.from(clock.options.ease) });
      h.unmount();
    }
    assert.deepEqual(records[0], records[1], 'Top and bottom arrivals use identical timing');
  }
});

test('REELS-CLOCK-02: exits and interrupted reentries continue from the rendered position without a jump', () => {
  const h = mount();
  h.visibleFraction(0.901);
  const arrival = h.animations[0];
  arrival.advance(0.6);
  const writes = arrival.source.writes.length;
  h.visibleFraction(0.1);
  assert.equal(arrival.stopped, true);
  const departure = h.animations[1];
  assert.equal(departure.from, 0.6); assert.equal(departure.target, 0);
  assert.ok(Math.abs(departure.options.duration - 1.1 * 0.6) < 1e-12);
  assert.equal(arrival.source.writes.length, writes, 'Reversing starts a clock without setting or snapping progress');
  assert.equal(h.progress, 0.6);
  departure.advance(0.5);
  assert.equal(h.progress, 0.3);
  const beforeReentry = departure.source.writes.length;
  h.visibleFraction(0.899);
  assert.equal(h.animations.length, 2, 'Returning before the section is in view does not prematurely restart arrival');
  assert.equal(departure.stopped, false);
  h.visibleFraction(0.901);
  const resumed = h.animations[2];
  assert.equal(departure.stopped, true);
  assert.equal(resumed.from, 0.3); assert.equal(resumed.target, 1);
  assert.ok(Math.abs(resumed.options.duration - 2.8 * 0.7) < 1e-12);
  assert.deepEqual(Array.from(resumed.options.ease), Array.from(arrival.options.ease));
  assert.equal(resumed.options.delay ?? 0, 0);
  assert.equal(resumed.source.writes.length, beforeReentry);
  assert.equal(h.progress, 0.3);
  resumed.finish();
  h.visibleFraction(0);
  h.animations.at(-1).finish();
  assert.equal(h.progress, 0);
  h.visibleFraction(0.901, 'below');
  assert.equal(h.animations.at(-1).options.duration, 2.8, 'A complete exit restores the same fresh-entry timing');
  h.unmount();
});

test('REELS-CLOCK-03: cleanup cancels its clock and reduced motion completes immediately without animating', () => {
  const h = mount();
  h.visibleFraction(0.901);
  const clock = h.animations[0];
  h.unmount();
  assert.equal(clock.stopped, true);
  h.visibleFraction(0); h.visibleFraction(0.901);
  assert.equal(h.animations.length, 1, 'Unmounted visibility subscriptions cannot start new clocks');

  const reduced = mount({ reducedMotion: true });
  assert.equal(reduced.progress, 1);
  reduced.visibleFraction(0.901);
  assert.equal(reduced.animations.length, 0);
  reduced.unmount();

  const changed = mount();
  changed.visibleFraction(0.901);
  changed.animations[0].advance(0.4);
  changed.setReducedMotion(true);
  assert.equal(changed.animations[0].stopped, true, 'Changing the preference cancels an in-flight clock');
  assert.equal(changed.progress, 1);
  changed.visibleFraction(0); changed.visibleFraction(0.901);
  assert.equal(changed.animations.length, 1, 'Reduced motion does not restart a clock after another entry');
  changed.unmount();
});

test('REELS-HEADING-01: the same accessible heading visibly travels to the top and returns without a duplicate title', () => {
  const h = mount();
  const textContent = node => Array.isArray(node) ? node.map(textContent).join('') : typeof node === 'string' ? node : node?.props ? textContent(node.props.children) : '';
  const headings = () => {
    const result = [];
    const visit = (node, ancestors = []) => {
      if (Array.isArray(node)) node.forEach(child => visit(child, ancestors));
      else if (node?.props) {
        if (node.type === 'h2') result.push({ node, ancestors });
        visit(node.props.children, [...ancestors, node]);
      }
    };
    visit(h.tree);
    return result;
  };
  const read = value => value?.get ? value.get() : value;
  assert.equal(headings().length, 1, 'The section exposes exactly one heading throughout its animation');
  const { node: heading, ancestors } = headings()[0];
  assert.equal(heading.props.id, 'initiatives-heading');
  assert.equal(textContent(heading).replace(/\s+/g, ' ').trim(), 'Stories That Create Change');
  const words = heading.props.children.filter(child => child?.props);
  assert.equal(words.length, 3, 'Each heading phrase moves within the original heading');
  const positions = () => words.map(word => Object.fromEntries(['x', 'y', 'scale'].map(key => [key, read(word.props.style[key])])));
  const assertVisible = () => {
    assert.equal(headings()[0].node, heading, 'The title remains the same element rather than being replaced');
    for (const node of [...ancestors, heading, ...words]) {
      assert.notEqual(node.props['aria-hidden'], true);
      assert.notEqual(node.props['aria-hidden'], 'true');
      assert.equal(read(node.props.style?.opacity) ?? 1, 1, 'Heading text and its ancestors never fade out during the travel');
    }
    for (const metrics of positions()) for (const value of Object.values(metrics)) assert.ok(Number.isFinite(value));
  };
  const initial = positions();
  assertVisible();
  h.visibleFraction(0.901);
  const arrival = h.animations[0];
  for (const fraction of [0.1,0.25,0.5,0.75,1]) {
    arrival.advance(fraction);
    assertVisible();
  }
  const final = positions();
  final.forEach((word, index) => {
    assert.ok(word.x > initial[index].x, 'Each phrase moves from the left introduction into the centered title');
    assert.ok(word.y < initial[index].y, 'Each phrase moves upward into the title row');
    assert.equal(word.y, final[0].y, 'The phrases finish on one shared title row');
  });
  arrival.finish();
  h.visibleFraction(0);
  const departure = h.animations.at(-1);
  for (const fraction of [0.25,0.5,0.75,1]) {
    departure.advance(fraction);
    assertVisible();
  }
  assert.deepEqual(positions(), initial, 'Leaving restores the original heading composition exactly');
  h.unmount();
});
