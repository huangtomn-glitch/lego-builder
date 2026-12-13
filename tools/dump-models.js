#!/usr/bin/env node
// 把 models.js 里的模型导出成 JSON，给 Blender 缩略图脚本用（也可以在测试里读）。
// 用法: node tools/dump-models.js [输出路径]   （默认 ./models.json）
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const out = process.argv[2] || path.join(root, 'models.json');

const src = fs.readFileSync(path.join(root, 'models.js'), 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'models.js' });
const models = sandbox.window.LEGO_MODELS;

// 调色板：从 main.js 的 COLORS 里抓 hex（顺序就是 ci 的索引）
const main = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
const colorBlock = main.slice(main.indexOf('const COLORS = ['), main.indexOf('];', main.indexOf('const COLORS = [')));
const colors = [...colorBlock.matchAll(/\{ name: '([^']+)', hex: 0x([0-9a-fA-F]+) \}/g)]
  .map(m => ({ name: m[1], hex: parseInt(m[2], 16) }));
if (colors.length < 16) throw new Error('COLORS 解析失败: ' + colors.length);

const payload = {
  colors,
  models: models.map(m => ({
    id: m.id,
    name: m.name,
    en: m.en || '',
    cat: m.cat,
    diff: m.diff,
    bricks: m.bricks.map(b => ({
      x: b.x, y: b.y, z: b.z, w: b.w, d: b.d, h: b.h, ci: b.ci,
      shape: b.shape || '', dir: b.dir || 0,
    })),
  })),
};
fs.writeFileSync(out, JSON.stringify(payload));
console.log('wrote', out, '| models:', payload.models.length, '| colors:', colors.length,
  '| bricks:', payload.models.reduce((n, m) => n + m.bricks.length, 0));