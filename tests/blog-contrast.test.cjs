const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('../client/node_modules/typescript');
const { createRequire } = require('node:module');
const palette = createRequire(path.join(__dirname, '../client/package.json'))('tailwindcss/colors');

function compile(file, imports) {
  const source = fs.readFileSync(path.join(__dirname, '../client/src/components/Blog', file), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require: imports });
  return module.exports;
}
const constants = compile('constants.tsx', name => name === 'react/jsx-runtime' ? { jsx: () => null } : {});
const helpers = compile('blogHelpers.ts', name => {
  if (name === './constants') return constants;
  if (name.endsWith('/ResponsiveImage')) return { getFallbackImageSource: value => value };
  return { __esModule: true, default: value => value };
});

const linear = value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function hexRgb(hex) { return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255); }
function colorLuminance(color) {
  if (color.startsWith('#')) return luminance(hexRgb(color).map(linear));
  // Tailwind v4 provides OKLCH colors. Convert through OKLab to linear sRGB.
  const [, lightness, chroma, hue] = color.match(/^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/) || [];
  assert.ok(lightness, `Supported palette color: ${color}`);
  const L = Number(lightness) / 100, C = Number(chroma), radians = Number(hue) * Math.PI / 180;
  const a = C * Math.cos(radians), b = C * Math.sin(radians);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return luminance([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s].map(value => Math.max(0, Math.min(1, value))));
}
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

test('BLOG-CONTRAST-01: every category chip passes AA for normal text on its actual tinted background', () => {
  for (const category of [...constants.CATEGORIES, { name: 'Unrecognized category' }]) {
    const style = helpers.getCategoryStyle(category.name);
    const tint = hexRgb(style.backgroundColor);
    const alpha = parseInt(style.backgroundColor.slice(7, 9), 16) / 255;
    for (const underlay of ['#ffffff', '#f9fafb']) {
      const backdrop = hexRgb(underlay);
      const background = luminance(tint.map((channel, index) => linear(channel * alpha + backdrop[index] * (1 - alpha))));
      const contrast = ratio(colorLuminance(style.color), background);
      assert.ok(contrast >= 4.5, `${category.name}: ${contrast.toFixed(2)}:1 against ${underlay}`);
    }
  }
});

test('BLOG-CONTRAST-02: every generated author-avatar background passes AA with white initials', () => {
  const classes = new Set(Array.from({ length: 17 }, (_, index) => helpers.getAvatarColor(String.fromCharCode(65 + index))));
  assert.equal(classes.size, 17);
  for (const name of classes) {
    const [, hue, shade] = name.split('-');
    const contrast = ratio(1, colorLuminance(palette[hue][shade]));
    assert.ok(contrast >= 4.5, `${name}: ${contrast.toFixed(2)}:1`);
  }
});

test('BLOG-CONTRAST-03: public metadata and primary orange controls pass AA in normal and hover states', () => {
  const examples = [
    [palette.gray[600], '#ffffff'], [palette.gray[600], '#f9fafb'],
    ['#042f2e', palette.orange[400]], ['#042f2e', palette.orange[300]],
    [palette.orange[700], '#ffffff'], [palette.orange[700], '#fff7ed'],
    [palette.orange[800], palette.orange[100]],
    [palette.red[700], '#ffffff'], [palette.teal[800], '#ffffff'],
  ];
  for (const [foreground, background] of examples) {
    const contrast = ratio(colorLuminance(foreground), colorLuminance(background));
    assert.ok(contrast >= 4.5, `${foreground} on ${background}: ${contrast.toFixed(2)}:1`);
  }
});
