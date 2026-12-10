// tools/gen_parts_list.cjs - 装備品・消費アイテムの効果一覧を、ゲームのデータ（src/data/careerData.js）から作る
// 使い方: node tools/gen_parts_list.cjs [HTMLの出力先]
//   → docs/parts_list.md を書き出す。HTMLの出力先を渡すと、絞り込みつきの一覧ページも書き出す
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const ctx = { window: { GAME: {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "src/data/careerData.js"), "utf8"), ctx);
const CD = ctx.window.GAME.CAREER_DATA;

const LEAGUES = ["ビギナー", "ノーマル", "エキスパート", "チャンピオン"];
const STAT = { speed: "スピード", accel: "かそく", brake: "ブレーキ", offroad: "オフロード", attack: "こうげき", durability: "たいきゅう", handling: "ハンドル" };
const mods = (m) => Object.entries(m || {}).map(([k, v]) => `${STAT[k]}${v > 0 ? "+" : ""}${v}`);
const yen = (n) => n.toLocaleString("ja-JP") + " G";
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const PERK_HELP = [
  ["スタートダッシュ", "GO! の瞬間に短いターボ。強いほど長い（約0.7〜1.8秒）"],
  ["オイルで滑らない", "オイルを踏んでもスピンしない"],
  ["早く立ち直る", "スピン・はじかれから元に戻るのが速い"],
  ["着地が安定", "斜め着地のグラつき時間が短い"],
  ["ジャンプ安定", "斜めに踏み切っても傾きが小さく、着地の減速が半分・2回目のバウンドなし"],
  ["受けるダメージ -n%", "体当たり・爆風で受けるダメージを減らす"],
  ["与えるダメージ +n%", "体当たりで与えるダメージを増やす（1回の上限35は同じ）"],
  ["はじかれ -n% ／ 吹き飛ばない", "体当たり・爆風ではじかれる量を減らす。重ねても最大65%減まで"],
  ["はじかれ +n%", "軽いボディの欠点。はじかれやすくなる"],
  ["ふっとばし +n%", "体当たりで相手をはじく量を増やす。タックルのふっとばし×2はタックル中だけ"],
  ["打たれ強さ（スピン -n%）", "当たったときのスピンと車体のよろけを小さくする。重ねても最大70%減まで"],
  ["岩を砕きやすい", "岩を削る力が増える"],
  ["アイテムを拾える範囲", "？ボックスを遠くから拾える"],
  ["タックルの再使用 -n%", "タックルを次に使えるまでの時間が短い"],
  ["ダッシュ回数アップ", "タックルを2〜3回ためて連続で出せる。再使用時間ごとに1回回復"],
  ["氷に強い／泥に強い", "氷／ダート・草の上ですべり・遅れが減る（数字は舗装との差を何%埋めるか）"],
  ["サスペンションの揺れ方", "サスペンションごとに、レース中の車体の傾き・沈み込み方が変わる（見た目だけ）。ソフト・ロングストロークはよく揺れ、ハード・スタビ・ローダウンはキビキビ"],
];

const slots = CD.SLOTS.map(s => ({ ...s, parts: CD.PARTS.filter(p => p.slot === s.id) }));
const boosts = CD.ITEMS.filter(i => i.kind === "boost"), carry = CD.ITEMS.filter(i => i.kind === "carry");

// ===== Markdown =====
let md = `# 装備品・消費アイテム 効果一覧\n\n`;
md += `> このファイルは \`node tools/gen_parts_list.cjs\` で src/data/careerData.js から自動生成しています（手で直さないでください）。\n\n`;
md += `- 装備品 ${CD.PARTS.length}種（ずっと使える。7つのスロットに1つずつ付ける）\n- 消費アイテム ${CD.ITEMS.length}種（個数を買い、使うと減る）\n`;
md += `- 解放：そのリーグを開けるとショップに並ぶ\n\n## 装備品\n\n`;
for (const s of slots) {
  md += `### ${s.jp}（${s.parts.length}種）\n\n| 名前 | 個性 | 性能 | 特殊能力 | 値段 | 解放 |\n|---|---|---|---|---:|---|\n`;
  for (const p of s.parts) md += `| ${p.name} | ${CD.TAGS[p.tag].jp} | ${mods(p.mods).join("・") || "—"} | ${p.perkText || "—"} | ${yen(p.price)} | ${LEAGUES[p.league]} |\n`;
  md += `\n`;
}
md += `## 消費アイテム\n\n### ブースト（レース前の準備で使う。そのレースだけ効く。1レース${CD.MAX_BOOST}つまで）\n\n| 名前 | 効果 | 値段 | 解放 |\n|---|---|---:|---|\n`;
for (const i of boosts) md += `| ${i.name} | ${i.desc} | ${yen(i.price)} | ${LEAGUES[i.league]} |\n`;
md += `\n### 持ち込み（走行中にアイテムボタンで使う。1レース${CD.MAX_CARRY}つまで。使わなかった分はレース後に戻る）\n\n| 名前 | 効果 | 値段 | 解放 |\n|---|---|---:|---|\n`;
for (const i of carry) md += `| ${i.name} | ${i.desc.replace("走行中に使う：", "")} | ${yen(i.price)} | ${LEAGUES[i.league]} |\n`;
md += `\n## 特殊能力の読み方\n\n| 表示 | 意味 |\n|---|---|\n` + PERK_HELP.map(([a, b]) => `| ${a} | ${b} |`).join("\n") + `\n`;
fs.mkdirSync(path.join(root, "docs"), { recursive: true });
fs.writeFileSync(path.join(root, "docs/parts_list.md"), md);
console.log("docs/parts_list.md", CD.PARTS.length, "parts,", CD.ITEMS.length, "items");

// ===== HTML =====
const out = process.argv[2];
if (out) {
  const tpl = fs.readFileSync(path.join(__dirname, "parts_list_template.html"), "utf8");
  const data = {
    leagues: LEAGUES, tags: CD.TAGS,
    slots: slots.map(s => ({ jp: s.jp, parts: s.parts.map(p => ({ name: p.name, tag: p.tag, desc: p.desc, mods: mods(p.mods), perk: p.perkText || "", price: p.price, league: p.league })) })),
    boosts: boosts.map(i => ({ name: i.name, desc: i.desc, price: i.price, league: i.league })),
    carry: carry.map(i => ({ name: i.name, desc: i.desc.replace("走行中に使う：", ""), price: i.price, league: i.league })),
    help: PERK_HELP, maxBoost: CD.MAX_BOOST, maxCarry: CD.MAX_CARRY,
  };
  fs.writeFileSync(out, tpl.replace("/*DATA*/null", JSON.stringify(data)).replace(/__COUNT__/g, `装備品${CD.PARTS.length}種・消費アイテム${CD.ITEMS.length}種`));
  console.log(out);
}
module.exports = { esc };
