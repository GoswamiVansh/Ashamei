const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('../client/node_modules/typescript');

// Exercise real component event handlers. Browser/Lighthouse audits separately
// cover computed contrast, responsive geometry and native dialog focus behavior.
function mount(file, options = {}) {
  let cursor = 0, tree;
  const slots = [], pending = [], listeners = new Map(), intervals = new Map(), calls = [];
  const location = { pathname: options.pathname || '/', hash: '' };
  const eventTarget = {
    addEventListener(name, fn) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(fn); },
    removeEventListener(name, fn) { listeners.get(name)?.delete(fn); },
  };
  const hooks = {
    useState(initial) { const id = cursor++; if (!(id in slots)) slots[id] = typeof initial === 'function' ? initial() : initial; return [slots[id], value => { slots[id] = typeof value === 'function' ? value(slots[id]) : value; }]; },
    useRef(initial) { const id = cursor++; return slots[id] ||= { current: initial }; },
    useCallback(fn, deps) { const id = cursor++; const old = slots[id]; if (!old || deps.some((value, index) => !Object.is(value, old.deps[index]))) slots[id] = { fn, deps }; return slots[id].fn; },
    useEffect(fn, deps) { const id = cursor++; const old = slots[id]; if (!old || !deps || deps.some((value, index) => !Object.is(value, old.deps?.[index]))) { slots[id] = { deps }; pending.push(() => { old?.cleanup?.(); slots[id].cleanup = fn(); }); } },
    memo: fn => fn,
  };
  const jsx = (type, props) => ({ type, props: props || {} });
  const response = async () => ({ ok: true, json: async () => ({ success: true, data: options.reviews || [] }) });
  const imports = name => {
    if (name === 'react') return hooks;
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'fragment' };
    if (name === 'react-router-dom') return { Link: 'a', useLocation: () => location, useNavigate: () => () => {} };
    if (name === 'framer-motion') return { motion: new Proxy({}, { get: (_, tag) => tag }), AnimatePresence: 'fragment', useInView: () => options.inView !== false, useReducedMotion: () => !!options.reducedMotion };
    if (name === 'lucide-react') return new Proxy({}, { get: (_, icon) => 'icon-' + String(icon) });
    if (name === 'swiper/react') return { Swiper: 'Swiper', SwiperSlide: 'SwiperSlide' };
    if (name === 'swiper/modules') return {};
    if (name === 'swiper/css') return {};
    if (name.endsWith('/api')) return { api: { post: async (url, body) => { calls.push({ url, body }); return options.post ? options.post(url, body) : { success: true }; } } };
    if (name.endsWith('/apiFetch')) return { apiFetch: async (url, init) => { calls.push({ url, init }); return options.fetch ? options.fetch(url, init) : response(); } };
    if (name.endsWith('/config')) return { API_BASE: '/api' };
    if (name.endsWith('/data')) return { programs: options.programs || [] };
    if (name.endsWith('/userContext')) return { useUser: () => ({ user: options.user, setUser() {}, logout() {} }) };
    if (name.endsWith('/blogHelpers')) return { getAvatarColor: () => 'bg-teal-700' };
    if (name.endsWith('/mediaUrl')) return { __esModule: true, default: value => value };
    return { __esModule: true, default: name.split('/').at(-1) };
  };
  const module = { exports: {} };
  const source = fs.readFileSync(path.join(__dirname, '../client/src', file + '.tsx'), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  vm.runInNewContext(compiled + (options.component ? `\nmodule.exports.default = ${options.component};` : ''), { require: imports, module, exports: module.exports, AbortController, Date, URL, console, DOMException, navigator: options.navigator || {},
    IntersectionObserver: class { observe() {} disconnect() {} },
    window: { ...eventTarget, scrollY: 0, location: { origin: 'http://localhost' } }, document: { ...eventTarget, get visibilityState() { return options.visibilityState || 'visible'; }, body: { style: {} }, getElementById: () => null },
    setTimeout: () => 1, clearTimeout() {}, setInterval(fn) { const id = intervals.size + 1; intervals.set(id, fn); return id; }, clearInterval(id) { intervals.delete(id); },
  });
  const render = () => { cursor = 0; tree = module.exports.default(options.props || {}); };
  const flush = () => { for (let index = 0; pending.length && index < 10; index++) { const work = pending.splice(0); work.forEach(fn => fn()); render(); } };
  const nodes = () => { const result = []; const visit = node => { if (Array.isArray(node)) node.forEach(visit); else if (node?.props) { result.push(node); visit(node.props.children); } }; visit(tree); return result; };
  const find = predicate => { const found = nodes().find(predicate); assert.ok(found, 'Expected accessible control'); return found; };
  const text = node => Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : typeof node === 'string' ? node : '';
  render(); if (!options.deferEffects) flush();
  return { render, flush, nodes, find, text, calls, intervals, async settle() { await new Promise(resolve => setImmediate(resolve)); render(); flush(); }, dispatch(name, event) { [...(listeners.get(name) || [])].forEach(fn => fn(event)); render(); flush(); } };
}

test('A11Y-01: footer newsletter has an associated label and announces successful submission', async () => {
  const h = mount('components/Footer');
  const input = h.find(node => node.type === 'input');
  assert.ok(h.nodes().some(node => node.type === 'label' && node.props.htmlFor === input.props.id));
  assert.equal(input.props.autoComplete, 'email');
  input.props.onChange({ target: { value: 'reader@example.test' } }); h.render();
  await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }); h.render();
  assert.equal(h.calls[0].body.email, 'reader@example.test');
  assert.match(h.text(h.find(node => node.props.role === 'status')), /Subscribed/);
});

test('A11Y-02: both newsletter variants have named email inputs and announce failure', async () => {
  for (const variant of ['default', 'inline']) {
    const h = mount('components/NewsletterForm', { props: { variant }, post: async () => { throw new Error('offline'); } });
    const input = h.find(node => node.type === 'input');
    assert.match(input.props['aria-label'], /Email address/);
    input.props.onChange({ target: { value: 'reader@example.test' } }); h.render();
    await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }); h.render();
    assert.match(h.text(h.find(node => node.props.role === 'alert')), /Failed/);
  }
});

test('A11Y-03: mobile menu reports state and Escape returns focus to its trigger', () => {
  const h = mount('components/Navbar');
  h.find(node => node.props['aria-label'] === 'Open menu').props.onClick(); h.render(); h.flush();
  const trigger = h.find(node => node.props['aria-label'] === 'Close menu');
  let restored = false;
  trigger.props.ref.current = { focus() { restored = true; } };
  assert.equal(trigger.props['aria-expanded'], true);
  assert.ok(h.nodes().some(node => node.type === 'nav' && node.props.id === trigger.props['aria-controls']));
  h.dispatch('keydown', { key: 'Escape' });
  assert.equal(restored, true);
  assert.equal(h.find(node => node.props['aria-label'] === 'Open menu').props['aria-expanded'], false);
});

test('A11Y-04: desktop disclosure buttons toggle and collapse after keyboard focus leaves', () => {
  const h = mount('components/Navbar');
  for (const id of ['about-menu', 'activities-menu']) {
    h.find(node => node.props['aria-controls'] === id).props.onClick({ detail: 0 }); h.render(); h.flush();
    assert.equal(h.find(node => node.props['aria-controls'] === id).props['aria-expanded'], true);
    h.find(node => node.props['aria-controls'] === id).props.onClick({ detail: 1 }); h.render(); h.flush();
    assert.equal(h.find(node => node.props['aria-controls'] === id).props['aria-expanded'], true, 'Pointer click preserves a menu already opened by hover');
    h.find(node => node.props['aria-controls'] === id).props.onClick({ detail: 0 }); h.render(); h.flush();
    assert.equal(h.find(node => node.props['aria-controls'] === id).props['aria-expanded'], false, 'Keyboard activation toggles an open disclosure');
    h.find(node => node.props['aria-controls'] === id).props.onClick({ detail: 0 }); h.render(); h.flush();
    const wrapper = h.find(node => typeof node.props.onBlur === 'function' && node.props.children?.[0]?.props?.['aria-controls'] === id);
    wrapper.props.onBlur({ currentTarget: { contains: () => false }, relatedTarget: {} }); h.render(); h.flush();
    assert.equal(h.find(node => node.props['aria-controls'] === id).props['aria-expanded'], false);
  }
});

test('A11Y-14: light article, account and missing pages have readable navigation while dark hero pages retain their overlay', () => {
  for (const pathname of ['/about', '/about/', '/blogs/published-story', '/blogs/missing-story', '/admin', '/profile', '/addBlog', '/missing-page', '/programs/unknown']) {
    const h = mount('components/Navbar', { pathname });
    assert.match(h.find(node => node.type === 'header').props.className, /bg-\[#FDFCF6\]/, pathname);
    assert.match(h.find(node => node.props['aria-label'] === 'Open menu').props.className, /text-\[#042F2E\]/, pathname);
  }
  for (const pathname of ['/', '/programs', '/programs/health-sector', '/get-involved', '/contact', '/blogs']) {
    const h = mount('components/Navbar', { pathname, programs: [{ slug: 'health-sector', title: 'Health Sector' }] });
    assert.match(h.find(node => node.type === 'header').props.className, /bg-transparent/, pathname);
  }
});

test('A11Y-05: all three engagement tracks support native checkbox selection and submission', async () => {
  const h = mount('pages/GetInvolved');
  for (const [title, field, endpoint] of [['Volunteer Your Time', 'interests', '/volunteer'], ['Institutional Partnership', 'focusAreas', '/partnership'], ['CSR Collaboration', 'csrPillars', '/csr']]) {
    h.find(node => node.type === 'button' && typeof node.props['aria-pressed'] === 'boolean' && h.text(node).includes(title)).props.onClick(); h.render();
    let choices = h.nodes().filter(node => node.type === 'input' && node.props.type === 'checkbox');
    assert.ok(choices.length > 1);
    assert.equal(choices[0].props.required, true);
    const selected = choices[1].props.value;
    choices[1].props.onChange(); h.render();
    choices = h.nodes().filter(node => node.type === 'input' && node.props.type === 'checkbox');
    assert.equal(choices[1].props.checked, true);
    assert.equal(choices.some(node => node.props.required), false);
    await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }); h.render();
    assert.equal(h.calls.at(-1).url, endpoint);
    assert.deepEqual(Array.from(h.calls.at(-1).body[field]), [selected]);
    assert.ok(h.nodes().some(node => node.props.role === 'status'));
  }
});

test('A11Y-06: testimonial rotation pauses on keyboard interaction and honors reduced motion/offscreen state', async () => {
  const reviews = [{ _id: '1', name: 'One', role: 'Member', comment: 'First' }, { _id: '2', name: 'Two', role: 'Volunteer', comment: 'Second' }];
  const h = mount('components/TestimonialSlider', { reviews }); await h.settle();
  assert.equal(h.intervals.size, 1);
  h.find(node => node.type === 'section').props.onFocusCapture(); h.render(); h.flush();
  assert.equal(h.intervals.size, 0);
  h.find(node => node.props['aria-label'] === 'Next Testimonial').props.onClick(); h.render(); h.flush();
  assert.match(h.text(h.find(node => node.props['aria-live'] === 'polite')), /Second/);
  h.find(node => node.type === 'section').props.onBlurCapture({ currentTarget: { contains: () => false }, relatedTarget: {} }); h.render(); h.flush();
  assert.equal(h.intervals.size, 1, 'Automatic rotation resumes after keyboard focus leaves');
  assert.equal(h.nodes().some(node => node.type === 'button' && /(?:Pause|Play) testimonials/.test(h.text(node))), false);
  for (const options of [{ reducedMotion: true }, { inView: false }]) { const paused = mount('components/TestimonialSlider', { reviews, ...options }); await paused.settle(); assert.equal(paused.intervals.size, 0); }
});

test('A11Y-15: team and initiative carousels resume automatically after interaction without pause controls', () => {
  for (const file of ['components/TeamCarousel', 'components/InitiativeReels']) {
    const h = mount(file, { props: { members: Array.from({length: 5}, (_,index) => ({name: 'Member ' + index})) } });
    const rotation = [];
    const swiper = { destroyed: false, animating: false, activeIndex: 0, autoplay: { start() { rotation.push('start'); }, stop() { rotation.push('stop'); } }, slideTo() {}, slidePrev() {}, slideNext() {} };
    h.find(node => node.type === 'Swiper').props.onSwiper(swiper); h.render(); h.flush();
    assert.equal(rotation.at(-1), 'start', file);
    const interaction = () => h.find(node => typeof node.props.onFocusCapture === 'function' && (typeof node.props.onMouseEnter === 'function' || typeof node.props.onPointerEnter === 'function'));
    const enter = interaction().props.onPointerEnter || interaction().props.onMouseEnter;
    const leave = interaction().props.onPointerLeave || interaction().props.onMouseLeave;
    enter({pointerType:'mouse'}); h.render(); h.flush(); assert.equal(rotation.at(-1), 'stop');
    leave({pointerType:'mouse'}); h.render(); h.flush(); assert.equal(rotation.at(-1), 'start');
    if (file.endsWith('InitiativeReels')) {
      enter({pointerType:'touch'}); h.render(); h.flush(); assert.equal(rotation.at(-1), 'start', 'A mobile tap cannot leave synthetic hover paused');
      interaction().props.onFocusCapture({target: {matches: () => false}}); h.render(); h.flush(); assert.equal(rotation.at(-1), 'start', 'Touch focus does not pause rotation');
    }
    interaction().props.onFocusCapture({target: {matches: () => true}}); h.render(); h.flush(); assert.equal(rotation.at(-1), 'stop');
    interaction().props.onBlurCapture({currentTarget: {contains: () => false}, relatedTarget: {}}); h.render(); h.flush(); assert.equal(rotation.at(-1), 'start');
    if (file.endsWith('TeamCarousel')) {
      h.find(node => node.props['aria-label'] === 'Next team member').props.onClick(); h.render(); h.flush();
      assert.equal(rotation.at(-1), 'start', 'Manual navigation does not permanently disable rotation');
    } else {
      assert.equal(h.nodes().some(node => /^(Previous|Next) initiative$/.test(node.props['aria-label'] || '')), false);
      assert.equal(h.find(node => node.type === 'Swiper').props.autoplay.disableOnInteraction, false);
    }
    assert.equal(h.nodes().some(node => node.type === 'button' && /Pause|Play carousel/.test((node.props['aria-label'] || '') + h.text(node))), false);
  }
});

test('A11Y-07: side reels center first; a settled center reel opens the correct viewer', () => {
  const h = mount('components/InitiativeReels');
  const centered = [];
  const swiper = { destroyed: false, animating: false, activeIndex: 4, realIndex: 0, autoplay: {start() {}, stop() {}}, slideToLoop(index) { centered.push(index); this.realIndex = index; this.activeIndex = (index + 4) % 12; this.animating = true; } };
  h.find(node => node.type === 'Swiper').props.onSwiper(swiper); h.render(); h.flush();
  const slides = h.nodes().filter(node => node.type === 'SwiperSlide');
  assert.equal(slides.length, 12, 'Two cycles provide enough slides for seamless looping');
  const slideContent = slides[3].props.children({ isVisible: true, isActive: false });
  const card = slideContent.props.children;
  const button = card.type(card.props);
  assert.equal(button.type, 'button');
  assert.match(button.props['aria-label'], /CSR/);
  assert.match(button.props['aria-label'], /^Center /);
  const opener = { focus() {} };
  button.props.onClick({ currentTarget: opener }); h.render();
  assert.deepEqual(centered, [3]);
  assert.equal(h.nodes().some(node => node.type?.name === 'ReelsModal'), false);
  button.props.onClick({ currentTarget: opener }); h.render();
  assert.equal(h.nodes().some(node => node.type?.name === 'ReelsModal'), false, 'Do not open a reel while it is still moving');
  swiper.animating = false;
  button.props.onClick({ currentTarget: opener }); h.render();
  const viewer = h.find(node => node.type?.name === 'ReelsModal');
  assert.equal(viewer.props.startIndex, 3);
  assert.equal(viewer.props.videos.length, 6);
  assert.equal(viewer.props.returnFocusTo, opener);
  assert.equal(h.find(node => node.type === 'Swiper').props.rewind, undefined);
  assert.equal(h.find(node => node.type === 'Swiper').props.loop, true);
  viewer.props.onClose(); h.render(); h.flush();
  const leftContent = h.nodes().filter(node => node.type === 'SwiperSlide')[1].props.children({isVisible:true,isActive:false});
  const left = leftContent.props.children.type(leftContent.props.children.props);
  left.props.onClick({currentTarget:opener}); h.render();
  assert.deepEqual(centered, [3,1]);
  assert.equal(h.nodes().some(node => node.type?.name === 'ReelsModal'), false);
  swiper.animating = false;
  const repeat = h.nodes().filter(node => node.type === 'SwiperSlide')[9].props.children({isVisible:true,isActive:false}).props.children;
  repeat.type(repeat.props).props.onClick({currentTarget:opener}); h.render();
  swiper.animating = false;
  repeat.type(repeat.props).props.onClick({currentTarget:opener}); h.render();
  const repeatedViewer = h.find(node => node.type?.name === 'ReelsModal');
  assert.equal(repeatedViewer.props.startIndex, 3, 'Repeated slots open the original video index');
  assert.equal(repeatedViewer.props.videos.length, 6);
});

test('REELS-01: a side tap during autoplay waits for the current transition then centers; swipes cannot open the viewer', () => {
  const h = mount('components/InitiativeReels');
  const centers = [];
  const swiper = {destroyed:false,animating:true,allowClick:true,realIndex:1,autoplay:{start(){},stop(){}},slideToLoop(index){centers.push(index);this.realIndex=index;this.animating=true;}};
  h.find(node=>node.type==='Swiper').props.onSwiper(swiper); h.render(); h.flush();
  const card = index => {
    const node=h.nodes().filter(node=>node.type==='SwiperSlide')[index].props.children({isVisible:true,isActive:false}).props.children;
    return node.type(node.props);
  };
  card(2).props.onClick({currentTarget:{}}); card(0).props.onClick({currentTarget:{}}); h.render();
  assert.deepEqual(centers,[],'Do not interrupt a smooth transition');
  swiper.animating=false;
  h.find(node=>node.type==='Swiper').props.onTransitionEnd(swiper); h.render();
  assert.deepEqual(centers,[0],'The most recent side tap centers after the transition');
  assert.equal(h.nodes().some(node=>node.type?.name==='ReelsModal'),false);
  swiper.animating=false; swiper.allowClick=false;
  card(0).props.onClick({currentTarget:{}}); h.render();
  assert.equal(h.nodes().some(node=>node.type?.name==='ReelsModal'),false,'A drag release is not an open click');
  h.find(node=>node.type==='Swiper').props.onTransitionEnd(swiper); assert.deepEqual(centers,[0]);
});

test('REELS-02: the section keeps direct reel interaction without navigation arrows or a View All action', () => {
  const h=mount('components/InitiativeReels');
  const layout=h.find(node=>node.type==='ReelsEntranceLayout');
  for (const action of ['onViewAll','onPrevious','onNext']) {
    assert.equal(layout.props[action],undefined,`${action} is no longer offered by the section`);
  }
  assert.equal(h.nodes().some(node=>node.type?.name==='ReelsCatalog'),false);
  const swiper=h.find(node=>node.type==='Swiper');
  assert.equal(swiper.props.keyboard.enabled,true,'Keyboard navigation remains available without arrow buttons');
  assert.equal(swiper.props.grabCursor,true,'The gallery remains directly draggable');
  assert.equal(swiper.props.loop,true);
});

test('REELS-03: the reel viewer retains named playback navigation, a close button and Escape dismissal',()=>{
  let closes=0;
  const h=mount('components/InitiativeReels',{component:'ReelsModal',props:{videos:[{_id:'1',title:'Community story',thumbnailUrl:'/poster.jpg'}],startIndex:0,returnFocusTo:{focus(){}},onClose(){closes++;}}});
  assert.equal(h.find(node=>node.type==='dialog').props['aria-label'],'Community story');
  for (const label of ['Previous initiative','Next initiative','Close reels viewer']) {
    assert.equal(h.find(node=>node.props['aria-label']===label).type,'button');
  }
  let prevented=false;
  h.find(node=>node.type==='dialog').props.onCancel({preventDefault(){prevented=true;}});
  assert.equal(prevented,true); assert.equal(closes,1);
  h.find(node=>node.props['aria-label']==='Close reels viewer').props.onClick(); assert.equal(closes,2);
  h.dispatch('keydown',{key:'Escape'}); assert.equal(closes,3);
});

test('A11Y-16: center viewer plays the selected attached video and pauses other videos', () => {
  const played = [], paused = [];
  const videos = [0,1].map(index => ({_id:String(index),title:'Video '+index,thumbnailUrl:'/poster.jpg',videoUrl:'/clip'+index+'.mp4'}));
  const h = mount('components/InitiativeReels', {component:'ReelsModal',deferEffects:true,props:{videos,startIndex:0,onClose(){},returnFocusTo:{isConnected:true,focus(){}}}});
  h.find(node => node.type === 'dialog').props.ref.current = {open:false,showModal(){this.open=true;},close(){},addEventListener(){},removeEventListener(){}};
  const elements = videos.map((_,index) => ({muted:false,currentTime:9,duration:10,play(){played.push(index);return Promise.resolve();},pause(){paused.push(index);},addEventListener(){},removeEventListener(){}}));
  h.nodes().filter(node=>node.type==='video').forEach((node,index)=>node.props.ref(elements[index]));
  h.flush();
  assert.deepEqual(played,[0]); assert.deepEqual(paused,[1]); assert.equal(elements[0].muted,true); assert.equal(elements[0].currentTime,0);
  h.dispatch('keydown',{key:'ArrowDown',preventDefault(){}});
  assert.deepEqual(played,[0,1]); assert.deepEqual(paused,[1,0]); assert.equal(elements[1].currentTime,0);
  h.dispatch('keydown',{key:'ArrowDown',preventDefault(){}});
  assert.deepEqual(played,[0,1,0]); assert.deepEqual(paused,[1,0,1]);
});

test('A11Y-17: only the visible center preview plays; sides, hidden sections and open dialogs pause playback', () => {
  const props = {thumbnailUrl:'/poster.jpg',videoUrl:'/clip.mp4',isCentered:false,shouldPlay:true};
  const cardOptions = {component:'VideoCard',deferEffects:true,props};
  const h = mount('components/InitiativeReels', cardOptions);
  let plays=0, pauses=0;
  const video = {muted:false,play(){plays++;return Promise.resolve();},pause(){pauses++;}};
  h.find(node=>node.type==='video').props.ref.current=video; h.flush();
  assert.equal(plays,0,'A visible side video does not play');
  assert.equal(pauses,1);
  assert.equal(h.find(node=>node.type==='video').props.src,undefined,'Side reels do not download the video source');
  assert.equal(h.find(node=>node.type==='video').props.autoPlay,false);

  props.isCentered=true; h.render(); h.flush();
  const preview = h.find(node=>node.type==='video');
  assert.equal(plays,1); assert.equal(video.muted,true);
  for (const property of ['autoPlay','muted','loop','playsInline']) assert.equal(preview.props[property],true);
  assert.equal(preview.props.src,'/clip.mp4');
  props.isCentered=false; h.render(); h.flush();
  assert.equal(pauses,2,'Leaving the center pauses the former active reel');
  assert.equal(h.find(node=>node.type==='video').props.src,'/clip.mp4','Previously played reels retain their buffered source when moving aside');
  assert.equal(h.find(node=>node.type==='video').props.preload,'none','Side reels do not preload additional media');
  props.isCentered=true; h.render(); h.flush(); assert.equal(plays,2,'Returning to the center restarts playback');
  cardOptions.inView=false; h.render(); h.flush();
  assert.equal(pauses,3,'A centered reel that is clipped out of view pauses');
  assert.equal(h.find(node=>node.type==='video').props.src,'/clip.mp4','Leaving the viewport does not discard the loaded video');
  assert.equal(h.find(node=>node.type==='video').props.autoPlay,false);
  cardOptions.inView=true; h.render(); h.flush(); assert.equal(plays,3);
  props.shouldPlay=false; h.render(); h.flush();
  assert.equal(pauses,4); assert.equal(h.find(node=>node.type==='video').props.src,'/clip.mp4');
  assert.equal(h.find(node=>node.type==='video').props.preload,'none');
  props.shouldPlay=true; h.render(); h.flush(); assert.equal(plays,4);

  const options = {};
  const carousel = mount('components/InitiativeReels',options);
  const visibleCard = (isActive=true) => carousel.nodes().filter(node=>node.type==='SwiperSlide')[1].props.children({isVisible:true,isActive}).props.children;
  assert.equal(visibleCard(false).props.shouldPlay,false,'The carousel never requests side-video playback');
  assert.equal(visibleCard().props.shouldPlay,true);
  options.visibilityState='hidden'; carousel.dispatch('visibilitychange',{});
  assert.equal(visibleCard().props.shouldPlay,false,'Background tabs do not keep downloading or playing previews');
  options.visibilityState='visible'; carousel.dispatch('visibilitychange',{});
  assert.equal(visibleCard().props.shouldPlay,true);
  const swiper={destroyed:false,animating:false,allowClick:true,realIndex:1,autoplay:{start(){},stop(){}}};
  carousel.find(node=>node.type==='Swiper').props.onSwiper(swiper); carousel.render(); carousel.flush();
  visibleCard().props.onClick({currentTarget:{focus(){}}}); carousel.render(); carousel.flush();
  assert.equal(carousel.find(node=>node.type?.name==='ReelsModal').props.startIndex,1,'Clicking the settled center opens that reel');
  assert.equal(visibleCard().props.shouldPlay,false,'The full-screen player pauses carousel previews');
  carousel.find(node=>node.type?.name==='ReelsModal').props.onClose(); carousel.render(); carousel.flush();
  assert.equal(visibleCard().props.shouldPlay,true,'Closing the viewer resumes the centered preview');
  for (const setting of [{inView:false},{reducedMotion:true}]) {
    const stopped=mount('components/InitiativeReels',setting);
    assert.equal(stopped.nodes().find(node=>node.type==='SwiperSlide').props.children({isVisible:true,isActive:true}).props.children.props.shouldPlay,false);
  }
});

test('REELS-05: play affordances remain on playable side reels and disappear when centered', () => {
  for (const media of [{ videoUrl: '/clip.mp4' }, { externalLink: 'https://example.test/community-reel' }]) {
    const props = { thumbnailUrl: '/poster.jpg', title: 'Community story', isCentered: false, shouldPlay: true, ...media };
    const h = mount('components/InitiativeReels', { component: 'VideoCard', props });
    const playIcons = () => h.nodes().filter(node => node.props.className === 'reel-card__play');
    assert.equal(playIcons().length, 1, 'A playable side reel offers a play affordance');
    props.isCentered = true; h.render(); h.flush();
    assert.equal(playIcons().length, 0, 'The center reel stays unobstructed');
    props.isCentered = false; h.render(); h.flush();
    assert.equal(playIcons().length, 1, 'The affordance returns when the reel moves to the side');
  }
  const photo = mount('components/InitiativeReels', { component: 'VideoCard', props: { thumbnailUrl: '/poster.jpg', isCentered: false } });
  assert.equal(photo.nodes().some(node => node.props.className === 'reel-card__play'), false, 'Photo-only stories do not imply playable video');
});

test('REELS-04: carousel rotation waits for the layout animation and resumes when it settles', () => {
  const h=mount('components/InitiativeReels');
  const rotation=[];
  const swiper={destroyed:false,animating:false,activeIndex:0,realIndex:0,autoplay:{start(){rotation.push('start');},stop(){rotation.push('stop');}}};
  h.find(node=>node.type==='Swiper').props.onSwiper(swiper); h.render(); h.flush();
  assert.equal(rotation.at(-1),'start');
  const transform=active=>{ h.find(node=>node.type==='ReelsEntranceLayout').props.onTransformingChange(active); h.render(); h.flush(); };
  transform(true); assert.equal(rotation.at(-1),'stop','Layout motion does not compete with carousel rotation');
  transform(false); assert.equal(rotation.at(-1),'start','Rotation resumes after the entrance animation');
  transform(true); assert.equal(rotation.at(-1),'stop','The return to the opening layout also pauses rotation');
  const interaction=h.find(node=>typeof node.props.onPointerEnter==='function');
  interaction.props.onPointerEnter({pointerType:'mouse'}); h.render(); h.flush();
  transform(false); assert.equal(rotation.at(-1),'stop','Finishing an animation preserves an intentional hover pause');
  h.find(node=>typeof node.props.onPointerLeave==='function').props.onPointerLeave({pointerType:'mouse'}); h.render(); h.flush();
  assert.equal(rotation.at(-1),'start');
});

test('A11Y-08: login keeps a named busy button, rejects repeated submissions, and announces failures', async () => {
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const h = mount('pages/Login', { fetch: () => pending });
  assert.ok(h.nodes().some(node => node.type === 'main'));
  assert.equal(h.nodes().filter(node => node.type === 'h1').length, 1);
  h.find(node => node.props['aria-label'] === 'Show password').props.onClick(); h.render();
  assert.equal(h.find(node => node.props.id === 'auth-password').props.type, 'text');
  assert.equal(h.find(node => node.props['aria-label'] === 'Hide password').props['aria-pressed'], true);
  const submit = h.find(node => node.type === 'form').props.onSubmit;
  const first = submit({ preventDefault() {} }); await submit({ preventDefault() {} }); h.render();
  assert.equal(h.calls.length, 1);
  assert.equal(h.find(node => node.type === 'form').props['aria-busy'], true);
  assert.match(h.text(h.find(node => node.type === 'button' && node.props.type === 'submit')), /Signing in/);
  assert.ok(h.nodes().filter(node => node.type === 'input').every(node => node.props.disabled));
  finish({ ok: false, json: async () => ({ success: false, message: 'Invalid email or password.' }) });
  await first; h.render();
  assert.match(h.text(h.find(node => node.props.role === 'alert')), /Invalid email or password/);
  assert.equal(h.find(node => node.type === 'form').props['aria-busy'], false);
});

test('LOGIN-01: gateway failures show service unavailability without parsing an empty or HTML response', async () => {
  for (const status of [502, 503, 504]) {
    const h = mount('pages/Login', { fetch: async () => ({ ok: false, status, json: async () => { throw new Error('Gateway response is not JSON'); } }) });
    await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }); h.render();
    assert.match(h.text(h.find(node => node.props.role === 'alert')), /Service temporarily unavailable/);
    assert.equal(h.find(node => node.type === 'form').props['aria-busy'], false);
    assert.equal(h.calls.length, 1);
  }
});

test('A11Y-09: signup labels and password instructions are connected to their fields', () => {
  const h = mount('pages/Login', { props: { defaultIsLogin: false } });
  assert.match(h.text(h.find(node => node.type === 'h1')), /Create an account/);
  for (const input of h.nodes().filter(node => node.type === 'input')) {
    assert.ok(h.nodes().some(node => node.type === 'label' && node.props.htmlFor === input.props.id));
    assert.ok(input.props.name);
  }
  const password = h.find(node => node.props.id === 'auth-password');
  assert.equal(password.props.autoComplete, 'new-password');
  assert.equal(password.props.minLength, 8);
  assert.ok(h.nodes().some(node => node.props.id === password.props['aria-describedby']));
});

test('A11Y-10: donation selections expose pressed state and invalid amounts announce an error before requests', async () => {
  const h = mount('pages/Donate');
  const monthly = h.find(node => node.type === 'button' && h.text(node) === 'Monthly');
  monthly.props.onClick(); h.render();
  assert.equal(h.find(node => node.type === 'button' && h.text(node) === 'Monthly').props['aria-pressed'], true);
  h.find(node => node.props.id === 'custom-amt').props.onChange({ target: { value: '-1' } }); h.render();
  assert.ok(h.nodes().filter(node => node.type === 'button' && h.text(node).startsWith('₹')).every(node => !node.props['aria-pressed']));
  await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }); h.render();
  assert.match(h.text(h.find(node => node.props.role === 'alert')), /at least ₹1/);
  assert.equal(h.calls.length, 0);
});

test('A11Y-11: comment editor is labelled and announces errors without losing the draft', async () => {
  let succeed = false;
  const user = { _id: 'qa-user', fullname: 'QA Tester' };
  const h = mount('components/Blog/BlogComments', { props: { blogId: 'qa-story' }, user, fetch: async (_url, init) => !init ? { ok: true, json: async () => [] } : succeed ? { ok: true, json: async () => ({ success: true, data: { _id: 'qa-comment', user, text: 'A test comment', createdAt: '2026-10-13T00:00:00Z' } }) } : { ok: false, json: async () => ({ message: 'Please try again later.' }) } });
  await h.settle();
  const editor = h.find(node => node.type === 'textarea');
  assert.ok(h.nodes().some(node => node.type === 'label' && node.props.htmlFor === editor.props.id));
  editor.props.onChange({ target: { value: 'A test comment' } }); h.render();
  await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }); h.render();
  assert.match(h.text(h.find(node => node.props.role === 'alert')), /Please try again later/);
  assert.equal(h.find(node => node.type === 'textarea').props.value, 'A test comment');
  succeed = true;
  await h.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }); h.render();
  assert.match(h.text(h.find(node => node.props.role === 'status')), /comment has been posted/);
  assert.equal(h.find(node => node.type === 'textarea').props.value, '');
});

test('A11Y-12: blog subscription input and icon-only button remain named while busy and announce success', async () => {
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const h = mount('components/Blog/SubscriptionBox', { fetch: () => pending });
  const input = h.find(node => node.type === 'input');
  assert.match(input.props['aria-label'], /Email address/);
  input.props.onChange({ target: { value: 'qa@example.test' } }); h.render();
  const submit = h.find(node => node.type === 'form').props.onSubmit;
  const first = submit({ preventDefault() {} }); await submit({ preventDefault() {} }); h.render();
  assert.equal(h.calls.length, 1);
  assert.match(h.find(node => node.type === 'button').props['aria-label'], /Subscribing/);
  assert.equal(h.find(node => node.type === 'form').props['aria-busy'], true);
  finish({ ok: true, json: async () => ({ success: true }) }); await first; h.render();
  assert.match(h.text(h.find(node => node.props.role === 'status')), /Subscribed successfully/);
});

test('A11Y-13: story sharing has a keyboard button and announces its copy-link fallback', async () => {
  const copied = [];
  const h = mount('components/Blog/BlogCard', { props: { post: { _id: 'qa-story', title: 'QA Story', content: '<p>Story text</p>', featuredImage: '/qa.webp', createdAt: '2026-10-13T00:00:00Z' } }, navigator: { clipboard: { writeText: async value => copied.push(value) } } });
  const share = h.find(node => node.props['aria-label'] === 'Share story: QA Story');
  assert.equal(share.type, 'button');
  assert.equal(share.props.type, 'button');
  await share.props.onClick(); h.render();
  assert.deepEqual(copied, ['http://localhost/blogs/qa-story']);
  assert.match(h.text(h.find(node => node.props.role === 'status')), /Story link copied/);
});
