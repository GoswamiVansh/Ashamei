const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('../client/node_modules/typescript');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..');
const jsx = (type, props) => ({ type, props: props || {} });
function load(relativePath, dependencies = {}, globals = {}) {
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(compiled, { module, exports: module.exports, URL, ...globals,
    require: name => name === 'react/jsx-runtime' ? { jsx, jsxs: jsx } : dependencies[name],
  });
  return module.exports;
}
const { optimizedImages } = load('client/src/utils/optimizedImages.ts');
const sourceImages = JSON.parse(fs.readFileSync(path.join(root, 'client/public/source-images/sources.json'), 'utf8'));
const { default: ResponsiveImage, unsplashImageSources, uploadedImageSources, getFallbackImageSource } = load('client/src/components/ResponsiveImage.tsx', {
  '../utils/optimizedImages': { optimizedImages },
  '../utils/config': { API_URL: 'http://localhost:5000' },
});

test('IMAGES-01: every responsive asset exists, matches its dimensions, and keeps transparent artwork transparent', async () => {
  let checked = 0;
  for (const [source, asset] of Object.entries(optimizedImages)) {
    const cached = sourceImages.images.find(image => image.url === source);
    const original = await sharp(path.join(root, 'client/public', cached?.source || asset.source || source)).metadata();
    for (const format of ['avif', 'webp']) {
      for (const variant of asset[format]) {
        assert.match(variant.src, /^\/optimized\/[a-zA-Z0-9.-]+\.[a-f0-9]{12}\.\d+\.(avif|webp)$/);
        const file = path.join(root, 'client/public', variant.src);
        assert.equal(fs.statSync(file).size, variant.bytes);
        const image = await sharp(file).metadata();
        assert.equal(image.width, variant.width);
        assert.ok(Math.abs(image.height - image.width * asset.height / asset.width) <= 1);
        if (original.hasAlpha) assert.equal(image.hasAlpha, true, `${source} must retain transparency`);
        checked++;
      }
    }
  }
  assert.ok(checked >= 100);
});

test('IMAGES-02: hero and logo stay within mobile image transfer budgets', () => {
  assert.ok(optimizedImages['/hero-banner.png'].avif.at(-1).bytes < 100 * 1024);
  assert.ok(optimizedImages['/hero-banner.png'].webp.at(-1).bytes < 160 * 1024);
  assert.ok(optimizedImages['/ashamei.png'].avif[0].bytes < 15 * 1024);
});

test('IMAGES-03: local picture exposes modern formats, intrinsic dimensions, and caller load priority', () => {
  const picture = ResponsiveImage({ src: '/hero-banner.png', alt: '', sizes: '100vw', loading: 'eager', fetchPriority: 'high', className: 'cover' });
  const [avif, webp, img] = picture.props.children.filter(Boolean);
  assert.equal(avif.props.type, 'image/avif');
  assert.equal(webp.props.type, 'image/webp');
  assert.equal(img.props.width, 1798);
  assert.equal(img.props.height, 875);
  assert.equal(img.props.loading, 'eager');
  assert.equal(img.props.fetchPriority, 'high');
  assert.equal(img.props.className, 'cover');
  assert.equal(img.props.sizes, '100vw');
});

test('IMAGES-04: Unsplash variants keep the same photo and attribution while bounding fallback transfer', () => {
  const original = 'https://images.unsplash.com/photo-123?auto=format&fit=crop&w=1200&q=90&crop=faces&ixid=attribution';
  const image = unsplashImageSources(original);
  assert.equal(new URL(image.src).searchParams.get('w'), '960');
  for (const candidate of image.srcSet.split(', ')) {
    const [url, descriptor] = candidate.split(' ');
    const parsed = new URL(url);
    assert.equal(parsed.pathname, '/photo-123');
    assert.equal(parsed.searchParams.get('crop'), 'faces');
    assert.equal(parsed.searchParams.get('ixid'), 'attribution');
    assert.equal(parsed.searchParams.get('q'), '75');
    assert.equal(parsed.searchParams.get('dpr'), '1');
    assert.equal(descriptor, `${parsed.searchParams.get('w')}w`);
    assert.ok(Number(parsed.searchParams.get('w')) <= 1200);
  }
});

test('IMAGES-05: fixed-ratio remote crops scale proportionally and explicit layout dimensions win', () => {
  const src = 'https://images.unsplash.com/photo-123?w=800&h=600&crop=faces&dpr=2';
  const image = ResponsiveImage({ src, alt: 'Community', width: 400, height: 300, sizes: '50vw' });
  assert.equal(image.props.width, 400);
  assert.equal(image.props.height, 300);
  assert.equal(image.props.sizes, '50vw');
  for (const candidate of image.props.srcSet.split(', ')) {
    const url = new URL(candidate.split(' ')[0]);
    assert.equal(Number(url.searchParams.get('h')) / Number(url.searchParams.get('w')), 0.75);
  }
});

test('IMAGES-06: uploads, unrelated hosts, and signed URLs are passed through without transformations', () => {
  for (const src of ['/uploads/photo.jpg', 'https://cdn.example.test/photo.jpg?signature=keep-me', 'https://images.unsplash.com.example.test/photo-123', 'http://images.unsplash.com/photo-123']) {
    assert.equal(unsplashImageSources(src), null);
    const image = ResponsiveImage({ src, alt: 'Photo', width: 640, height: 480 });
    assert.equal(image.props.src, src);
    assert.equal(image.props.srcSet, undefined);
    assert.equal(image.props.width, 640);
    assert.equal(image.props.loading, 'lazy');
  }
});

test('IMAGES-07: an explicit caller srcSet is not replaced by generated picture sources', () => {
  const image = ResponsiveImage({ src: '/hero-banner.png', alt: '', srcSet: '/custom.webp 640w', sizes: '50vw' });
  assert.equal(image.type, 'img');
  assert.equal(image.props.srcSet, '/custom.webp 640w');
  assert.equal(image.props.sizes, '50vw');
});

test('IMAGES-13: only known local upload paths get bounded responsive variants, retaining intrinsic layout props', () => {
  const filename = '2a307c37-e039-4ae7-812c-a4bfee3674bb.png';
  for (const src of [`/uploads/${filename}`, `http://localhost:5000/uploads/${filename}`]) {
    const image = ResponsiveImage({ src, alt: 'Story', sizes: '50vw', width: 800, height: 500 });
    assert.equal(image.props.src, `${src}?w=960&format=webp`);
    assert.equal(image.props.sizes, '50vw');
    assert.equal(image.props.width, 800);
    assert.equal(image.props.height, 500);
    assert.equal(image.props.srcSet.split(', ').length, 6);
    assert.ok(image.props.srcSet.split(', ').every(value => /\?w=(320|480|640|960|1280|1600)&format=webp \d+w$/.test(value)));
  }
  for (const src of [`https://external.test/uploads/${filename}`, `/uploads/${filename}?signature=private`, '/uploads/.story-documents/file.pdf', '/uploads/../secret.png', '/uploads/%2e%2e%2fsecret.png']) {
    assert.equal(uploadedImageSources(src), null);
  }
});

test('IMAGES-14: an upload variant failure tries the original once before the caller fallback, without a loop', () => {
  const src = '/uploads/2a307c37-e039-4ae7-812c-a4bfee3674bb.png';
  const removed = [];
  const target = { src: 'variant', removeAttribute: name => removed.push(name) };
  let calls = 0;
  const image = ResponsiveImage({ src, alt: '', onError: event => { calls++; event.currentTarget.src = '/fallback.webp'; } });
  image.props.onError({ currentTarget: target });
  assert.equal(target.src, src);
  assert.deepEqual(removed, ['srcset', 'sizes']);
  assert.equal(calls, 0);
  image.props.onError({ currentTarget: target });
  assert.equal(target.src, '/fallback.webp');
  image.props.onError({ currentTarget: target });
  assert.equal(calls, 1);
});

test('IMAGES-15: the auth portrait crop retains centered cover composition at full source sharpness', () => {
  const mobile = optimizedImages['/loginBG-mobile.png'];
  assert.equal(mobile.source, '/loginBG.png');
  assert.equal(mobile.height, 941);
  assert.ok(mobile.avif.at(-1).bytes < 100 * 1024);
  assert.ok(mobile.avif.at(-1).bytes < optimizedImages['/loginBG.png'].avif.at(-1).bytes / 2);
  for (const [width, height] of [[390, 844], [375, 1100], [320, 1300], [412, 915]]) {
    const scale = height / 941;
    const originalOffset = (1672 * scale - width) / 2;
    const croppedOffset = mobile.crop.left * scale + (mobile.width * scale - width) / 2;
    assert.ok(Math.abs(originalOffset - croppedOffset) < 1);
  }
  for (const file of ['client/src/pages/Login.tsx', 'client/src/components/PasswordRecoveryLayout.tsx']) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(source, /mobileSrc="\/loginBG-mobile.png"/);
    assert.match(source, /mobileSizes="82vh"/);
    assert.match(source, /sizes="\(max-width: 1023px\) 1672px, \(max-aspect-ratio: 1672\/941\) 178vh, 100vw"/);
  }
});

test('IMAGES-08: existing fixed photos resolve to local files without introducing replacement photos', () => {
  assert.equal(sourceImages.failures.length, 0);
  assert.equal(sourceImages.images.length, 10);
  for (const cached of sourceImages.images) {
    const picture = ResponsiveImage({ src: cached.url, alt: 'Original site photograph' });
    assert.equal(picture.type, 'picture');
    const image = picture.props.children.at(-1);
    assert.match(image.props.src, /^\/optimized\/source-images-photo-/);
    assert.doesNotMatch(image.props.srcSet, /https?:\/\//);
    assert.equal(image.props.width, cached.width);
    assert.equal(image.props.height, cached.height);
    assert.ok(cached.referencedBy.length > 0);
  }
});

test('IMAGES-09: fallback handlers clear failed picture candidates and cannot loop on a failed fallback', () => {
  const removed = [];
  const sources = [0, 1].map(index => ({ removeAttribute: name => removed.push(`source-${index}:${name}`) }));
  const target = { src: '', parentElement: { tagName: 'PICTURE', querySelectorAll: () => sources }, removeAttribute: name => removed.push(`img:${name}`) };
  let calls = 0;
  const picture = ResponsiveImage({ src: '/hero-banner.png', alt: '', onError: event => {
    calls++;
    assert.deepEqual(removed, ['source-0:srcset', 'source-1:srcset', 'img:srcset', 'img:sizes']);
    event.currentTarget.src = '/fallback.webp';
  } });
  const image = picture.props.children.at(-1);
  image.props.onError({ currentTarget: target });
  assert.equal(target.src, '/fallback.webp');
  image.props.onError({ currentTarget: target });
  assert.equal(calls, 1);
});

test('IMAGES-10: single-image fallbacks select a local asset at the requested size', () => {
  const source = 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=80';
  assert.match(getFallbackImageSource(source, 300), /\.320\.webp$/);
  assert.match(getFallbackImageSource(source), /\.960\.webp$/);
  assert.equal(getFallbackImageSource('/uploads/custom.jpg'), '/uploads/custom.jpg');
});

test('IMAGES-11: the linked favicon is small, square, and keeps transparent branding', async () => {
  const html = fs.readFileSync(path.join(root, 'client/index.html'), 'utf8');
  const icon = html.match(/<link\s+rel="icon"[^>]*href="([^"]+)"/);
  assert.ok(icon, 'The document provides a browser icon');
  const file = path.join(root, 'client/public', icon[1]);
  assert.ok(fs.statSync(file).size < 5 * 1024, 'Favicon should stay below 5 KiB');
  const metadata = await sharp(file).metadata();
  assert.equal(metadata.width, 64);
  assert.equal(metadata.height, 64);
  assert.equal(metadata.hasAlpha, true);
});

test('IMAGES-12: portrait hero art direction preserves the visible crop while reducing transfer', () => {
  const { default: Hero } = load('client/src/components/Hero.tsx', {
    'react-router-dom': { Link: 'a' },
    './ResponsiveImage': { __esModule: true, default: ResponsiveImage },
  });
  let heroProps;
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node?.props) return;
    if (node.type === ResponsiveImage) heroProps = node.props;
    visit(node.props.children);
  }
  visit(Hero());
  assert.equal(heroProps.src, '/hero-banner.png');
  assert.equal(heroProps.mobileSrc, '/hero-banner-mobile.png');
  assert.equal(heroProps.mobileMedia, '(max-width: 639px) and (max-aspect-ratio: 768/875)');
  const mobile = optimizedImages[heroProps.mobileSrc];
  assert.equal(mobile.source, '/hero-banner.png');
  assert.deepEqual(JSON.parse(JSON.stringify(mobile.crop)), { left: 670, top: 0, width: 768, height: 875 });
  assert.ok(mobile.avif.at(-1).bytes < 50 * 1024);
  assert.ok(mobile.avif.at(-1).bytes < optimizedImages[heroProps.src].avif.at(-1).bytes * 0.65);
  for (const [viewportWidth, viewportHeight] of [[390, 844], [375, 667], [320, 568], [412, 915]]) {
    const scale = viewportHeight / 875;
    const originalOffset = (1798 * scale - viewportWidth) * 0.65;
    const croppedOffset = mobile.crop.left * scale + (mobile.width * scale - viewportWidth) * 0.65;
    assert.ok(Math.abs(originalOffset - croppedOffset) < 1, 'Visible composition must differ by less than one screen pixel');
  }
  const picture = ResponsiveImage(heroProps);
  const [mobileAvif, mobileWebp] = picture.props.children[0].props.children;
  assert.equal(mobileAvif.props.media, heroProps.mobileMedia);
  assert.equal(mobileWebp.props.media, heroProps.mobileMedia);
  assert.equal(mobileAvif.props.sizes, '88vh');
  assert.equal(mobileAvif.props.width, 768);
  assert.equal(mobileAvif.props.height, 875);
  assert.match(mobileAvif.props.srcSet, /hero-banner-mobile/);
  assert.match(picture.props.children.at(-1).props.src, /hero-banner\./);
});

function blogHeroImages(bannerOverride) {
  const constants = load('client/src/components/Blog/constants.tsx', { 'lucide-react': new Proxy({}, { get: (_, name) => `icon-${String(name)}` }) });
  const { default: BlogHero } = load('client/src/components/Blog/BlogHero.tsx', {
    react: { useState: initial => [initial, () => {}], useEffect: () => {} },
    'lucide-react': { Search: 'icon-search' },
    './constants': constants,
    '../../utils/mediaUrl': { __esModule: true, default: (value, fallback) => value || fallback },
    '../ResponsiveImage': { __esModule: true, default: ResponsiveImage, getFallbackImageSource },
  });
  const images = [];
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node?.props) return;
    if (node.type === ResponsiveImage) images.push(node.props);
    visit(node.props.children);
  }
  visit(BlogHero({ banner: bannerOverride || constants.DEFAULT_BLOG_BANNER, search: '', onSubmit: () => {} }));
  return images;
}

test('BLOG-IMAGES-01: every default blog banner photograph is local and the main photo is prioritized', () => {
  const images = blogHeroImages();
  assert.equal(images.length, 4);
  for (const props of images) {
    const image = ResponsiveImage(props);
    assert.equal(image.type, 'picture');
    assert.match(image.props.children.at(-1).props.src, /^\/optimized\//);
  }
  const main = images.find(image => image.alt === 'Ashamei Foundation field work');
  assert.equal(main.loading, 'eager');
  assert.equal(main.fetchPriority, 'high');
  assert.equal(images[0].fetchPriority, 'low');
});

test('BLOG-IMAGES-02: custom uploaded banner photos retain their URLs and use a local failure fallback', () => {
  const images = blogHeroImages({ backgroundImage: '/uploads/background.jpg', mainImage: '/uploads/main.jpg', sideImageOne: '/uploads/one.jpg', sideImageTwo: '/uploads/two.jpg' });
  for (const props of images) {
    const image = ResponsiveImage(props);
    assert.equal(image.type, 'img');
    assert.equal(image.props.src, props.src);
    const target = { src: props.src, removeAttribute() {} };
    image.props.onError({ currentTarget: target });
    assert.match(target.src, /^\/optimized\//);
  }
});

function revealHarness({ top = 1000, mobile = false, reduced = false, observerAvailable = true } = {}) {
  let state, effect, callback, observer;
  const node = { getBoundingClientRect: () => ({ top }) };
  class Observer {
    constructor(fn) { callback = fn; observer = this; }
    observe(element) { this.observed = element; }
    unobserve(element) { this.unobserved = element; }
    disconnect() { this.disconnected = true; }
  }
  const window = { innerHeight: 800, matchMedia: query => ({ matches: query.includes('reduced-motion') ? reduced : mobile }) };
  if (observerAvailable) window.IntersectionObserver = Observer;
  const { default: ScrollReveal } = load('client/src/components/ScrollReveal.tsx', {
    react: { useRef: () => ({ current: node }), useState: initial => [state ??= initial, value => { state = value; }], useEffect: fn => { effect = fn; } },
  }, { window, IntersectionObserver: Observer });
  const render = () => ScrollReveal({ children: 'Always readable', delay: 1 });
  const initial = render();
  const cleanup = effect();
  return { initial, render, enter: () => callback([{ isIntersecting: true, target: node }]), observer: () => observer, cleanup };
}

test('MOTION-01: first-visible, mobile, reduced-motion, and unsupported-browser content never waits for observation', () => {
  for (const options of [{ top: 100 }, { mobile: true }, { reduced: true }, { observerAvailable: false }]) {
    const h = revealHarness(options);
    assert.doesNotMatch(h.initial.props.className, /opacity-0|translate-y-4/);
    assert.doesNotMatch(h.render().props.className, /opacity-0|translate-y-4/);
    assert.equal(h.observer(), undefined);
  }
});

test('MOTION-02: below-fold desktop sections use a small transform while remaining visible', () => {
  const h = revealHarness();
  assert.doesNotMatch(h.initial.props.className, /opacity-/);
  assert.match(h.render().props.className, /motion-safe:translate-y-4/);
  assert.doesNotMatch(h.render().props.className, /opacity-/);
  h.enter();
  assert.match(h.render().props.className, /translate-y-0/);
  assert.ok(h.observer().unobserved);
  h.cleanup();
  assert.equal(h.observer().disconnected, true);
});
