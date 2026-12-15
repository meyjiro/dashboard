// 金庫の読み方（app.html の vaultParse）の検査。本物の金庫は暗号なので、同じ書き方の「にせの金庫」で確かめる。
// 2026-12-15 メグ「題名がメグ提供になってる」「パスワードをコピーすると余計な文章が入ってる」の再発防止。
import fs from 'node:fs';
const s = fs.readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const src = s.slice(s.indexOf('const V_SECRET_KEY'), s.indexOf('let vaultCache'));
const tsrc = s.match(/const icon = t => .*\n.*\n\s*const vTitle = .*\n/)[0];
const { vaultParse, name, vTitle } = new Function(src + tsrc + '; return { vaultParse, name, vTitle };')();
const fake = `# ログイン情報
# 💳 お金
## Bitkub（タイの取引所・本人名義・2026-10-04 メグ提供）
- ID: a@example.com ／ パスワード:Pw123@x（2026-12-14 メグ提供・新しいパスワード）
- 入金アドレス（10/4 確認）: USDT（TRC20/Tron）TAAAAAAAAAAAAAAAAAAAAAAAAA ／ BTC（Bitcoin）bc1qaaaaaaaaaaaaaaaaaaaaaaaaaa
- API（見るだけ・2026-12-14 作成・名前 x-readonly）: API Key \`abcdef0123456789abcdef0123456789\` ／ API Secret \`ZZZZ0123456789ZZZZ0123456789ZZZZ\`
## IBKR — 証券口座
- **ログインID: \`user1\`／パスワード: \`Pw2\`**
## 💳 カード（末尾0000）（2026-09-25 メグ提供）
- 有効期限: 2029年10月（10/29）
- 名義: TARO YAMADA（裏の署名は T.Y）
# 🌐 サイト
## 🔴 3サイトの管理画面（2026-08-10 メグ提供）
| サイト | 管理画面URL | ID | パスワード |
|---|---|---|---|
| **A** | https://a.example.com/wp-admin/ | \`ida\` | \`pwa\` |
| **B** | https://b.example.com/wp-admin/ | \`idb\` | \`pwb\` |
## テスト環境
- Basic認証: ユーザー **lab** ／ パスワード **lab-pw**（サイト全体の入口）
## 忍者AdMax（広告・Lとも／真夜中用。2026-09-14 メグ登録）
- パスワード: pw9（末尾 ! なし）
## Paxum（受け取り・2026-10-04）
- https://portal.example.com ／ b@example.com ／ パスワード: Pw3!x ／ 電話 +66 00 000 0000
## X（ドル箱）
### スペイン語版（2026-10-07）
- @novias_x（表示名 N）。既存アカウントを転用（10/7）。パスワード: Pw4（あとで変更可）
## Apple ID（2026-09-22 メグ提供）
- APIキー（cli）: 0123456789abcdef0123456789abcdef → 設定済み
`;
const cats = vaultParse(fake);
const cards = Object.fromEntries(cats.flatMap(c => c.cards).map(c => [name(vTitle(c.title)) || vTitle(c.title), c]));
const get = (card, key) => { const f = (cards[card] || { fields: [] }).fields.find(f => f.k === key); return f ? f.v : undefined; };
const want = [
  ['題名: Bitkub', Object.keys(cards).includes('Bitkub（タイの取引所・本人名義）')],
  ['題名: Apple ID', Object.keys(cards).includes('Apple ID')],
  ['題名: 絵文字を外す', Object.keys(cards).includes('3サイトの管理画面') && Object.keys(cards).includes('カード（末尾0000）')],
  ['題名: どのサイト用かを残す', Object.keys(cards).includes('忍者AdMax（広告・Lとも／真夜中用）')],
  ['説明を値から外す', get('Bitkub（タイの取引所・本人名義）', 'パスワード') === 'Pw123@x' && get('忍者AdMax（広告・Lとも／真夜中用）', 'パスワード') === 'pw9'],
  ['→ の説明を外す', get('Apple ID', 'APIキー（cli）') === '0123456789abcdef0123456789abcdef'],
  ['ID／パスワードを分ける', get('IBKR — 証券口座', 'ログインID') === 'user1' && get('IBKR — 証券口座', 'パスワード') === 'Pw2'],
  ['API Key と Secret', get('Bitkub（タイの取引所・本人名義）', 'API Key') === 'abcdef0123456789abcdef0123456789' && get('Bitkub（タイの取引所・本人名義）', 'API Secret') === 'ZZZZ0123456789ZZZZ0123456789ZZZZ'],
  ['入金アドレス', get('Bitkub（タイの取引所・本人名義）', '入金アドレス USDT（TRC20/Tron）') === 'TAAAAAAAAAAAAAAAAAAAAAAAAA'],
  ['有効期限は 月/年', get('カード（末尾0000）', '有効期限') === '10/29'],
  ['名義', get('カード（末尾0000）', '名義') === 'TARO YAMADA'],
  ['表は列ごと', (cards['3サイトの管理画面'].fields.filter(f => f.g === 'B').map(f => f.k + '=' + f.v).join(',')) === '管理画面URL=https://b.example.com/wp-admin/,ID=idb,パスワード=pwb'],
  ['Basic認証', get('テスト環境', 'Basic認証 ユーザー') === 'lab' && get('テスト環境', 'Basic認証 パスワード') === 'lab-pw'],
  ['見出しのない行', get('Paxum（受け取り）', 'URL') === 'https://portal.example.com' && get('Paxum（受け取り）', 'メール') === 'b@example.com' && get('Paxum（受け取り）', 'パスワード') === 'Pw3!x'],
  ['文中のパスワード', get('X（ドル箱）', 'パスワード') === 'Pw4' && get('X（ドル箱）', 'アカウント') === '@novias_x' && !cards['X（ドル箱）'].memos.join(' ').includes('Pw4')],
];
const bad = want.filter(w => !w[1]).map(w => w[0]);
if (bad.length) { console.log('🔴 金庫の読み方:', bad.join(' ／ ')); if (process.argv.includes('-v')) console.log(JSON.stringify(cards, null, 1)); process.exit(1); }
console.log('🟢 金庫の読み方（' + want.length + '項目）');
