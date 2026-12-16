// 给页面引用的本地脚本加版本号（?v=xxx），这样每次发布后浏览器（尤其是 Safari）一定拿到新文件，不会继续用缓存的旧版
// 用法：node tools/bump-version.js   （提交之前跑一次）
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'index.html');
let s = fs.readFileSync(file, 'utf8');
const v = Date.now().toString(36);
const before = s;
s = s.replace(/(<script src="(?:models|levels|i18n|main)\.js)(\?v=[0-9a-z]+)?(")/g, (m, a, _b, c) => a + '?v=' + v + c);
fs.writeFileSync(file, s);
console.log(before === s ? 'index.html: 版本号没变' : 'index.html: 脚本版本号 -> ' + v);
