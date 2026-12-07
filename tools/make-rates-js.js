// data/rates.json から data/rates.js を作る（rates.json を直したら実行する）
// 実行：node tools/make-rates-js.js
// rates.js は index.html をファイルのまま直接開いたとき用の予備。中身は rates.json と同じ。
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '..', 'data');
const json = fs.readFileSync(path.join(dir, 'rates.json'), 'utf8');
JSON.parse(json); // 書き間違いがあればここで止まる
const out = '// 自動生成：直接編集しない。data/rates.json を直して node tools/make-rates-js.js を実行する\n'
  + 'window.KEI_RATES = ' + json.trim() + ';\n';
fs.writeFileSync(path.join(dir, 'rates.js'), out);
console.log('data/rates.js を更新しました');
