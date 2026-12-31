// game/data/careerData.js - 大会と部品のデータ：パーツ・リーグ・ライバル・賞金
(function (G) {
  // ===== パーツ：7か所×6種 =====
  //   どれも「得意」と「苦手」を持つ。値段が高い部品ほど強いのではなく、長所も短所も極端になる。標準＝弱点なし
  //   m … 掛け算で効く性能  rough … 悪路の強さへの足し算  ty … 路面ごとの食いつき  lg … 何番目のリーグから買えるか
  //   x … 特別な効き目：df=速いほど食いつく stab=着地で失速しない slip=スリップストリームの倍率 airbrk=止まる力 sight=夜の見通し fogsight=霧と吹雪の見通し
  //        flash=後ろの車にスリップストリームを使わせない gyro=向きが乱れない regen=ブレーキで充電 cata=かならず飛び出す thrust=空中ブースト last=傷つくほど速い over=電池が空でもブースト（ボディが減る）
  //        flap=可変ウイング bare=ウイングなし windup=踏み続けると伸びる trickle=自然に充電（1秒あたり） solar=日ざしで充電 dturbo=ドリフトの終わりで加速 rescue=空になると充電（1周1回） paddle=水をかく lift=車高が高い two=2段変速 slide=柵ですべる   sp … その説明（画面の札）
  //   f … 走りのくせ：hd=サスの硬さ dp=はねを吸う力 sk=砂や泥でうまる sl=ぬれた道ですべる ic=氷ですべる wh=前輪の浮きやすさ（合わないと挙動が乱れる）
  //   wet … 雨の日の食いつき  good / bad … 画面に出す長所と短所
  //   main … ひとことで言うと  d … 何に効く場所か（説明の吹き出しと、部品の画面に出す）
  G.SLOTS = [
    { id: "motor", jp: "モーター", main: "最高速と加速", d: "速さの中心。直線の長いコースは最高速、カーブの多いコースは加速の強い物が向く。速い物ほど、バッテリーを食う" },
    { id: "battery", jp: "バッテリー", main: "ブースト", d: "ブーストの長さ、強さ、たまる早さが変わる。重い物は加速が鈍る" },
    { id: "tyre", jp: "タイヤ", main: "路面との相性", d: "加速もカーブもブレーキも、路面に合うかで決まる。合わないタイヤは、いちばん大きく損をする" },
    { id: "susp", jp: "サスペンション", main: "荒れた道か、平らなカーブか", d: "土やデコボコを速く走るか、平らな道でふんばるか。着地ではねるかどうかも決まる" },
    { id: "body", jp: "ボディ", main: "頑丈さと重さ", d: "軽いと加速がよいが、こわれやすく押し負ける。重いと頑丈だが、出足が鈍い" },
    { id: "bumper", jp: "バンパー", main: "ぶつかり合い", d: "タックルの威力と、せり合いで押す力が変わる。撃破をねらうならここ" },
    { id: "gear", jp: "駆動", main: "力の伝え方", d: "カーブの曲がり方、ドリフト、立ち上がりが変わる" },
    { id: "wing", jp: "ウイング", main: "空気の使い方", d: "高速カーブ、ジャンプの着地、前の車の後ろ、ブレーキ。どこで得をするかを選ぶ" },
    { id: "light", jp: "ライト", main: "夜と霧の見え方", d: "夜や霧の中で、どこまで先が見えるか。明るい物は、バッテリーを少し食う" },
    { id: "elec", jp: "電子装備", main: "走りの特殊能力", d: "性能の数字は変わらない代わりに、ほかの部品にはない走り方が1つできるようになる" },
  ];
  const tyre = (o) => { const [soil, pave, ice] = o, t = {}; for (const k of ["dirt", "mud", "grass", "sand"]) t[k] = soil; for (const k of ["asphalt", "carpet", "wood", "tatami", "concrete", "stone", "steel"]) t[k] = pave; for (const k of ["snow", "deep", "ice"]) t[k] = ice; return Object.assign(t, o[3]); };
  G.PARTS = [
    // ----- モーター -----
    { id: "m1", slot: "motor", lg: 0, price: 900, jp: "トルクモーター", good: "立ち上がりが鋭い", bad: "直線でのびない", f: { wh: -0.24 }, m: { acc: 1.25, vmax: 0.988 } },
    { id: "m8", slot: "motor", lg: 0, price: 1000, jp: "スピードモーター", good: "最高速がのびる", bad: "ドリフトやせり合いで、電池がたまりにくい", m: { vmax: 1.018, charge: 0.7 } },
    { id: "m5", slot: "motor", lg: 0, price: 900, jp: "省エネモーター", good: "電池が長もち、よくたまる", bad: "速さも加速もおとなしい", m: { use: 0.72, charge: 1.2, vmax: 0.987, acc: 0.96 } },
    { id: "m2", slot: "motor", lg: 1, price: 1600, jp: "高回転モーター", good: "最高速がいちばん高い", bad: "一度止まると、なかなか伸びない", m: { vmax: 1.032, acc: 0.8 } },
    { id: "m6", slot: "motor", lg: 1, price: 1800, jp: "ターボモーター", good: "ブースト中は別の車になる", bad: "ふだんは遅い", m: { bst: 1.55, vmax: 0.978, acc: 0.97 } },
    { id: "m3", slot: "motor", lg: 2, price: 2800, jp: "ブラシレスモーター", good: "速さも加速も少し上がる", bad: "電池を食う", m: { vmax: 1.01, acc: 1.07, use: 1.35 } },
    { id: "m4", slot: "motor", lg: 3, price: 4200, jp: "レース用モーター", good: "速さも加速も大きく上がる", bad: "電池がすぐ切れ、熱でもろい", m: { vmax: 1.018, acc: 1.1, use: 1.6, charge: 0.75, tough: 0.92 } },
    { id: "m7", slot: "motor", lg: 2, price: 2700, jp: "ロングランモーター", good: "全開を続けるほど、じわじわ伸びる", bad: "アクセルを緩めると、伸びが最初にもどる", sp: "踏み続けて最高速 +5%", m: { vmax: 0.963, acc: 0.86 }, x: { windup: 1 } },
    // ----- バッテリー -----
    { id: "b1", slot: "battery", lg: 0, price: 800, jp: "大容量バッテリー", good: "ブーストが長く続く", bad: "重くて加速が鈍る", m: { use: 0.72, weight: 1.06, acc: 0.88 } },
    { id: "b5", slot: "battery", lg: 0, price: 800, jp: "軽量バッテリー", good: "軽くて出足がよい", bad: "すぐ空になる", m: { acc: 1.12, weight: 0.94, use: 1.3 } },
    { id: "b2", slot: "battery", lg: 1, price: 1500, jp: "急速充電バッテリー", good: "ドリフトやせり合いで、すぐたまる", bad: "ブーストが弱い", m: { charge: 1.45, bst: 0.7 } },
    { id: "b6", f: { sk: 0.15 }, slot: "battery", lg: 1, price: 1500, jp: "鉛バッテリー", good: "どっしり重く、押し負けない", bad: "加速が鈍く、少しのびない", m: { weight: 1.1, push: 1.1, tough: 1.03, acc: 0.92, vmax: 0.995 } },
    { id: "b3", slot: "battery", lg: 2, price: 2600, jp: "高出力バッテリー", good: "ブーストが強烈", bad: "一瞬で終わる", m: { bst: 1.5, use: 1.5 } },
    { id: "b4", slot: "battery", lg: 3, price: 4000, jp: "レース用バッテリー", good: "強いブーストと早い充電", bad: "当たるとこわれやすい", m: { bst: 1.14, charge: 1.1, tough: 0.88 } },
    { id: "b7", slot: "battery", lg: 1, price: 1600, jp: "自然充電バッテリー", good: "何もしなくても、少しずつたまり続ける", bad: "ドリフトやせり合いでは、ほとんどたまらない", sp: "いつでも自然に充電", m: { charge: 0.3 }, x: { trickle: 1.7 } },
    // ----- タイヤ -----
    { id: "t1", f: { sk: 0, sl: 0.15, ic: 0.35 }, slot: "tyre", wet: 1.05, lg: 0, price: 800, jp: "スパイクタイヤ", good: "土・泥・芝・砂に強い", bad: "舗装や室内ですべる", ty: tyre([1.11, 0.94, 1.02, { mud: 1.2, sand: 1.16 }]) },
    { id: "t2", f: { sk: 0.6, sl: 1, ic: 1 }, slot: "tyre", wet: 0.86, lg: 0, price: 800, jp: "スリックタイヤ", good: "舗装・室内・板に強い", bad: "土と雪ではすべる", ty: tyre([0.91, 1.1, 0.86, { mud: 0.84 }]) },
    { id: "t9", f: { sk: 0.4, sl: 0.5, ic: 0.5 }, slot: "tyre", wet: 0.96, lg: 0, price: 900, jp: "細身タイヤ", good: "転がりが軽く、直線でのびる", bad: "細いぶん、カーブで少しふくらむ", m: { vmax: 1.009, grip: 0.94 } },
    { id: "t3", f: { sk: 0.2, sl: 0.4, ic: 0 }, slot: "tyre", wet: 1.03, lg: 1, price: 1500, jp: "スタッドタイヤ", good: "雪と氷に食いつく", bad: "ほかの路面では重い", m: { vmax: 0.997 }, ty: tyre([1, 0.95, 1.14, { ice: 1.45, deep: 1.18 }]) },
    { id: "t5", f: { sk: 0.62, sl: 0.75, ic: 0.8 }, slot: "tyre", wet: 0.92, lg: 1, price: 1500, jp: "ハードタイヤ", good: "転がりが軽く、最高速がのびる", bad: "カーブでふんばれない", m: { vmax: 1.017 }, ty: tyre([0.94, 0.95, 0.92, {}]) },
    { id: "t6", f: { sk: 0, sl: 0.55, ic: 0.4 }, slot: "tyre", wet: 0.96, lg: 2, price: 2600, jp: "ワイドタイヤ", good: "カーブが速く、押されてもずれない", bad: "加速が鈍い", m: { grip: 1.07, push: 1.07, acc: 0.93 } },
    { id: "t4", f: { sk: 0.35, sl: 0.3, ic: 0.3 }, slot: "tyre", wet: 1.06, lg: 3, price: 4200, jp: "ソフトタイヤ", good: "どの路面でも強く食いつく", bad: "転がりが重く、最高速が落ちる", m: { vmax: 0.984, use: 1.1 }, ty: tyre([1.11, 1.11, 1.11, {}]) },
    { id: "t7", f: { sk: 0.35, sl: 0, ic: 0.5 }, slot: "tyre", wet: 1.24, lg: 1, price: 1600, jp: "レインタイヤ", good: "雨の日はだれよりも食いつく", bad: "かわいた道ではすぐ負ける", sp: "雨の食いつき +24%", ty: tyre([0.93, 0.93, 0.96, {}]) },
    { id: "t8", f: { sk: 0, sl: 0.1, ic: 0.9 }, slot: "tyre", wet: 1.03, lg: 1, price: 1500, jp: "パドルタイヤ", good: "砂・泥・深い雪・水たまりを、かき分けて進む", bad: "固い道では、すべって進まない", sp: "水たまりで浮かない", x: { paddle: 1 }, ty: tyre([1, 0.8, 0.8, { sand: 1.3, mud: 1.34, deep: 1.3, snow: 1.08, puddle: 1.16 }]) },
    // ----- サスペンション -----
    { id: "s1", f: { hd: -0.35, dp: 0.2 }, slot: "susp", lg: 0, price: 700, jp: "ロングダンパー", good: "荒れた道とデコボコの専門", bad: "平らなカーブでゆれる", sp: "デコボコで続けて跳べる", m: { grip: 0.955 }, rough: 0.14, su: { soak: 1 } },
    { id: "s6", f: { hd: 0.62 }, slot: "susp", lg: 0, price: 700, jp: "ハードサス", good: "平らな道と押し合いでふんばる", bad: "荒れた道とジャンプではねる", m: { push: 1.14 }, rough: -0.12, su: { flat: 0.08 } },
    { id: "s2", f: { hd: 0.36 }, slot: "susp", lg: 1, price: 1500, jp: "ローダウンサス", good: "平らなカーブがとても速い", bad: "荒れた道と着地で腹をこする", m: { vmax: 1.003 }, rough: -0.2, su: { flat: 0.1, belly: 1 } },
    { id: "s5", f: { hd: -0.48 }, slot: "susp", lg: 1, price: 1500, jp: "ソフトサス", good: "流しやすく、よくたまる", bad: "平らなカーブで遅い", m: { drift: 1.09, charge: 1.25, grip: 0.95 }, rough: 0.03, su: { soak: 0.12 } },
    { id: "s3", f: { hd: 0, dp: 0.6 }, slot: "susp", lg: 2, price: 2600, jp: "オイルダンパー", good: "着地がなめらか。どこでも安定", bad: "重くて加速が鈍い", m: { grip: 1.01, acc: 0.95, weight: 1.04 }, rough: 0.1, su: { soak: 0.7 } },
    { id: "s4", f: { hd: 0.25, dp: 0.3 }, slot: "susp", lg: 3, price: 4000, jp: "レース用サス", good: "平らな道も荒れた道も速い", bad: "とても折れやすい", m: { grip: 1.01, tough: 0.88 }, rough: 0.08, su: { soak: 0.45, flat: 0.045 } },
    { id: "s7", f: { hd: -0.2, dp: 0.2 }, slot: "susp", lg: 1, price: 1600, jp: "ハイリフトサス", good: "車高が高く、デコボコも水たまりも乗り越える", bad: "平らなカーブで傾き、大きくふくらむ", sp: "水たまりで浮きにくい", m: { grip: 0.98 }, rough: 0.2, x: { lift: 1 }, su: { soak: 1.15, flat: -0.07 } },
    // ----- ボディ -----
    { id: "d1", slot: "body", lg: 0, price: 800, jp: "軽量ボディ", good: "加速がよい", bad: "軽くて押し負ける", m: { acc: 1.09, weight: 0.92, tough: 0.95 } },
    { id: "d2", slot: "body", lg: 0, price: 900, jp: "強化ボディ", good: "こわれにくい", bad: "加速が落ちる", m: { tough: 1.18, acc: 0.95 } },
    { id: "d5", slot: "body", lg: 1, price: 1600, jp: "空力ボディ", good: "最高速がのびる", bad: "せり合いで押される", m: { vmax: 1.011, push: 0.85, weight: 0.97, acc: 0.97 } },
    { id: "d6", slot: "body", lg: 1, price: 1600, jp: "トゲつきボディ", good: "ぶつけるほど相手が傷つく", bad: "空気の抵抗が大きい", m: { power: 1.26, vmax: 0.991 } },
    { id: "d3", f: { sk: 0.2 }, slot: "body", lg: 2, price: 2600, jp: "重装甲ボディ", good: "重くて頑丈、当たり負けしない", bad: "加速が鈍く、最高速ものびない", m: { weight: 1.12, tough: 1.21, acc: 0.93, vmax: 0.993 } },
    { id: "d4", slot: "body", lg: 3, price: 4000, jp: "カーボンボディ", good: "軽くて加速がよく、よく曲がる", bad: "紙のようにもろい", m: { acc: 1.08, grip: 1.02, weight: 0.95, tough: 0.85, vmax: 0.999 } },
    // ----- バンパー -----
    { id: "p1", f: { wh: -0.05 }, slot: "bumper", lg: 0, price: 800, jp: "スチールバンパー", good: "タックルが痛い", bad: "前が重く、曲がりにくい", m: { power: 1.2, weight: 1.03, grip: 0.98, acc: 0.98 } },
    { id: "p5", f: { wh: 0.15 }, slot: "bumper", lg: 0, price: 700, jp: "ショートノーズ", good: "鼻先が軽く、よく曲がる", bad: "ぶつかると弱い", m: { grip: 1.025, acc: 1.03, tough: 0.92, power: 0.85 } },
    { id: "p2", f: { wh: -0.15 }, slot: "bumper", lg: 1, price: 1500, jp: "ワイドバンパー", good: "せり合いで押しこむ", bad: "風を受けて、のびない", m: { push: 1.26, vmax: 0.992 } },
    { id: "p6", f: { wh: -0.3 }, slot: "bumper", lg: 1, price: 1600, jp: "角バンパー", good: "一撃がとても重い", bad: "押し合いは苦手", m: { power: 1.4, push: 0.75, weight: 0.97 } },
    { id: "p3", slot: "bumper", lg: 2, price: 2600, jp: "スプリングバンパー", good: "受けた衝撃をはね返す", bad: "こちらの攻撃も軽くなる", m: { tough: 1.18, power: 0.8, acc: 0.97 } },
    { id: "p4", f: { wh: -0.2 }, slot: "bumper", lg: 3, price: 4000, jp: "レース用バンパー", good: "押す力も一撃も最上級", bad: "自分もこわれやすい", m: { power: 1.28, push: 1.18, tough: 0.87 } },
    { id: "p7", f: { wh: -0.1 }, slot: "bumper", lg: 0, price: 800, jp: "スライドバンパー", good: "柵に当たっても、失速せずにすべる", bad: "タックルが、とても弱い", sp: "柵で失速しない", m: { power: 0.6, push: 0.94 }, x: { slide: 1 } },
    // ----- 駆動 -----
    { id: "g1", slot: "gear", lg: 0, price: 900, jp: "ボールデフ", good: "カーブで外へふくらまない", bad: "立ち上がりが少し鈍い", m: { grip: 1.06, acc: 0.94 } },
    { id: "g5", slot: "gear", lg: 0, price: 900, jp: "直結ギア", good: "悪路でも力強く進む", bad: "カーブでふくらむ", m: { acc: 1.08, vmax: 0.992, grip: 0.95 }, rough: 0.07 },
    { id: "g2", slot: "gear", lg: 1, price: 1500, jp: "ドリフトギア", good: "すべらせて曲がると、速くてたまる", bad: "ふつうに曲がると遅い", m: { drift: 1.12, charge: 1.3, grip: 0.95 } },
    { id: "g6", slot: "gear", lg: 1, price: 1600, jp: "ハイギヤ", good: "長い直線でのび続ける", bad: "カーブの立ち上がりが重い", m: { vmax: 1.022, acc: 0.84 } },
    { id: "g3", slot: "gear", lg: 2, price: 2600, jp: "ワンウェイギア", good: "カーブからの立ち上がりが速い", bad: "ドリフトが苦手で、たまりにくい", m: { acc: 1.08, grip: 1.02, drift: 0.9, charge: 0.8 } },
    { id: "g4", slot: "gear", lg: 3, price: 4200, jp: "レース用ギア", good: "曲がる・滑る・加速する、が全部上がる", bad: "電池を食い、こわれやすい", m: { grip: 1.03, acc: 1.07, drift: 1.05, use: 1.35, tough: 0.93 } },
    { id: "g7", slot: "gear", lg: 2, price: 2800, jp: "2段変速ギア", good: "出足も最高速も、両方よい", bad: "変速の一瞬、加速が抜ける", sp: "自動で切り替わる2段ギア", m: { charge: 0.85 }, x: { two: 1 } },
    // ----- ウイング -----
    { id: "w1", f: { wh: -0.25 }, slot: "wing", lg: 0, price: 1000, jp: "大型ウイング", good: "速いほど、カーブで路面に食いつく", bad: "空気の抵抗で、のびない", sp: "高速カーブ +16%", m: { vmax: 0.997, acc: 0.98 }, x: { df: 0.16 } },
    { id: "w2", slot: "wing", lg: 1, price: 1500, jp: "ジャンプウイング", good: "着地で失速せず、よくたまる", bad: "平らな道では重いだけ", sp: "着地の失速なし・充電1.4倍", m: { acc: 0.95, vmax: 0.996, weight: 1.02 }, x: { stab: 1 } },
    { id: "w3", slot: "wing", lg: 1, price: 1500, jp: "スリップウイング", good: "前の車の後ろで、ぐんぐんのびる", bad: "一人で走ると、ふつうより遅い", sp: "スリップストリーム2倍", m: { vmax: 0.997, grip: 0.99 }, x: { slip: 2 } },
    { id: "w4", slot: "wing", lg: 2, price: 2400, jp: "エアブレーキ", good: "カーブのぎりぎりまで、つっこめる", bad: "板が重く、出足が鈍い", sp: "ブレーキ +35%", m: { brake: 1.35, acc: 0.98 }, x: { airbrk: 1.35 } },
    { id: "w6", slot: "wing", lg: 0, price: 900, jp: "ウイングレス", good: "空気の抵抗がなく、直線が速い", bad: "速いカーブで、後ろがふらつく", sp: "ウイングを外す", m: { vmax: 1.009 }, x: { bare: 1 } },
    { id: "w5", slot: "wing", lg: 3, price: 3600, jp: "可変ウイング", good: "直線では寝て伸び、曲がるとき立って食いつく", bad: "立つまで一瞬遅れ、切り返しに弱い", sp: "自動で動くウイング", m: { acc: 0.94, vmax: 0.993 }, x: { flap: 1 } },
    // ----- ライト -----
    { id: "l4", slot: "light", lg: 0, price: 700, jp: "LEDライト", good: "電池をほとんど食わない", bad: "暗くて、夜は先が見えない", sp: "夜の見通し −25%", m: { use: 0.88 }, x: { sight: 0.75 } },
    { id: "l1", slot: "light", lg: 0, price: 900, jp: "強力ライト", good: "夜でも、ずっと先まで照らす", bad: "電池を食う", sp: "夜の見通し +60%", m: { use: 1.12 }, x: { sight: 1.6, fogsight: 1.1 } },
    { id: "l2", slot: "light", lg: 1, price: 1400, jp: "フォグランプ", good: "霧と吹雪を、黄色い光がつらぬく", bad: "少し重い", sp: "霧の見通し +60%", m: { acc: 0.98, weight: 1.02 }, x: { sight: 1.1, fogsight: 1.6, amber: 1 } },
    { id: "l3", slot: "light", lg: 2, price: 2400, jp: "テールフラッシュ", good: "後ろにつかれても、追いこまれない", bad: "後ろを照らすので、夜は暗い", sp: "後ろの車のスリップを封じる", m: { use: 1.06 }, x: { flash: 1, sight: 0.8 } },
    // ----- 電子装備（走りの特殊能力。性能の数字は変えず、できることを1つ足す。弱点も能力そのものが持つ） -----
    { id: "e1", slot: "elec", lg: 0, price: 1200, jp: "ジャイロ", good: "着地でも水たまりでも、向きが乱れない", bad: "ドリフトが浅く、たまりにくい", sp: "姿勢を自動でたもつ", x: { gyro: 1 } },
    { id: "e2", slot: "elec", lg: 0, price: 1200, jp: "回生ブレーキ", good: "ブレーキをかけるたび、電池がたまる", bad: "ドリフトでは、半分しかたまらない", sp: "ブレーキ・惰性・下り坂で充電", x: { regen: 1 } },
    { id: "e3", slot: "elec", lg: 1, price: 1500, jp: "発進ブースター", good: "スタートと復帰で、かならず飛び出す", bad: "走り出したら、何も起きない", sp: "ロケットスタート確定", x: { cata: 1 } },
    { id: "e4", slot: "elec", lg: 1, price: 1800, jp: "空中スラスター", good: "空中でブーストすると、前へ伸びる", bad: "跳ばないコースでは、出番がない", sp: "空中ブースト", x: { thrust: 1 } },
    { id: "e7", slot: "elec", lg: 1, price: 1600, jp: "太陽電池", good: "晴れた昼なら、走るだけで電池がたまる", bad: "夜・雨・室内では、まったくたまらない", sp: "日ざしで充電（昼は満点、夕方は半分）", x: { solar: 1 } },
    { id: "e8", slot: "elec", lg: 1, price: 1800, jp: "ドリフトターボ", good: "ドリフトを終えた瞬間、すべったぶんだけ飛び出す", bad: "ドリフトでは、電池がまったくたまらない", sp: "ドリフトの終わりで加速", x: { dturbo: 1 } },
    { id: "e9", slot: "elec", lg: 2, price: 2600, jp: "緊急チャージ", good: "電池を使い切ると、すぐに3分の1ほどもどる", bad: "1周に1回だけ。使い切らないと働かない", sp: "空になると充電（1周1回）", x: { rescue: 1 } },
    { id: "e5", slot: "elec", lg: 2, price: 2800, jp: "逆境回路", good: "傷つくほど、速くなる", bad: "無傷のあいだは、何も起きない", sp: "ピンチで加速", x: { last: 1 } },
    { id: "e6", slot: "elec", lg: 3, price: 3800, jp: "リミッター解除装置", good: "電池が空でも、ブーストできる", bad: "そのあいだ、自分のボディが傷つく", sp: "ボディを削ってブースト", x: { over: 1 } },
    // ----- 宝の地図の部品（solo）：お店には並ばず、ストーリーで掘り当てる。一人用なので、お店のどの部品より強い。人と競う対戦では使えない（G.fairSet で外す） -----
    { id: "rm", solo: true, slot: "motor", lg: 9, price: 0, jp: "手巻きモーター", good: "出足も最高速も、お店のモーターとは別物", bad: "電池の減りが、少し早い", sp: "お宝：町でいちばんのモーター", m: { acc: 1.4, vmax: 1.012, use: 1.25 } },
    { id: "rb", solo: true, f: { sk: 0.1 }, slot: "battery", lg: 9, price: 0, jp: "ゼンマイ電池", good: "きれいに着地するたび、電池がどっとたまる。ドリフトでもよくたまる", bad: "少し重い", sp: "お宝：着地の充電が 9倍", m: { weight: 1.03, charge: 1.15 }, x: { spring: 8 } },
    { id: "rt", solo: true, f: { sk: 0, sl: 0.35, ic: 0.1 }, slot: "tyre", wet: 1.1, lg: 9, price: 0, jp: "山の細工タイヤ", good: "土でも雪でも砂でも、道のない所を飛ぶように走る", bad: "舗装と室内では、ふつうのタイヤ", sp: "お宝：悪路で敵なし", ty: tyre([1.2, 1.0, 1.2, { mud: 1.3, sand: 1.3, ice: 1.35, deep: 1.3 }]) },
    { id: "rw", solo: true, f: { wh: -0.2 }, slot: "wing", lg: 9, price: 0, jp: "うろこのウイング", good: "飛ばすほど、カーブに吸いつく。直線でもじゃまにならない", bad: "出足が、ほんの少しにぶる", sp: "お宝：高速カーブ +45%", m: { vmax: 1.012, acc: 0.98 }, x: { df: 0.45 } },
    { id: "re", solo: true, slot: "elec", lg: 9, price: 0, jp: "月光電池", good: "走るだけで、電池がたまり続ける。屋外の夜は、あふれるほど", bad: "昼と室内では、たまり方がゆっくり", sp: "お宝：いつでも充電（夜は満点）", x: { moon: 1 } },
    { id: "rd", solo: true, slot: "body", lg: 9, price: 0, jp: "船の木のボディ", good: "軽いのに、とても頑丈。水たまりにも、荒れた道にも強い", bad: "体当たりの威力は、ふつうのボディと同じ", sp: "お宝：波を切る船のボディ", m: { acc: 1.09, vmax: 1.012, tough: 1.3, grip: 1.02, weight: 0.98 }, rough: 0.08, x: { lift: 1 } },
    { id: "rl", solo: true, slot: "light", lg: 9, price: 0, jp: "灯台のレンズ", good: "夜も霧も、昼のように見える。電池がよくたまり、長もちする", bad: "体当たりや押し合いは、強くならない", sp: "お宝：見通し2倍。後ろの車のスリップも封じる", m: { use: 0.8, charge: 1.2, bst: 1.05 }, x: { sight: 2, fogsight: 2, flash: 1 } },
    { id: "rg", solo: true, slot: "gear", lg: 9, price: 0, jp: "観覧車の歯車", good: "登り坂で落ちず、下り坂でどんどん速くなる。曲がるのも、すべるのも得意", bad: "電池の減りが、少し早い", sp: "お宝：坂道が、ぜんぶ味方になる", m: { grip: 1.045, acc: 1.09, drift: 1.08, vmax: 1.006, use: 1.15 }, x: { coast: 1 } },
  ];
  // 商品名（すべて架空）。jp＝商品名、kind＝種類
  const NAME = {
    m1: "グランドトルク27T", m5: "エコドライブ35T", m8: "シティランナー19T", m2: "レッドゾーン11T", m6: "ターボバースト17T", m3: "サイレントBL 3500", m4: "鬼神BL-R 6500",
    b1: "ロングラン5000", b5: "フェザーセル1800", b2: "クイックチャージ3000", b6: "ヘビーブロック6V", b3: "ボルトキャノン", b4: "コンペセルR",
    t1: "グランドクロウ", t2: "ゼロスリック", t9: "スリムライン30", t3: "アイスファング", t5: "ストリーム60", t6: "ワイドグリッパー", t4: "ネオソフト30",
    s1: "ロングストローク85", s6: "ソリッドロッド", s2: "ローダウンGT", s5: "スイングソフト", s3: "オイルマスター400", s4: "コンペダンパーR",
    d1: "フェザーシェル", d2: "タフシェル", d5: "エアロブレード", d6: "スパイクアーマー", d3: "ヘビーアーマー", d4: "カーボンゼロ",
    p1: "スチールホーン", p5: "ショートノーズS", p2: "ワイドガード", p6: "ハンマーヘッド", p3: "スプリングガード", p4: "バトルラムR",
    g1: "ボールデフPRO", g5: "ダイレクトロック", g2: "ドリフトマスター", g6: "ハイギヤード68", g3: "ワンウェイGT", g4: "コンペドライブR",
    t7: "レインマスター", m7: "ノンストップ21T", b7: "トリクルチャージ", t8: "パドルモンスター", s7: "ハイリフター", p7: "スライドガード", g7: "ツインギヤPRO", w5: "アクティブフラップ", w6: "ウイングレスZ", w1: "ダウンフォースGT", w2: "スカイスタビ", w3: "スリップハンター", w4: "エアアンカー",
    l4: "エコルミナ", l1: "サーチビームX", l2: "イエローフォグ", l3: "テールフラッシュ", e1: "ジャイロキーパー", e2: "リジェネR", e3: "カタパルトGO", e4: "エアスラスター", e5: "ラストスパート", e6: "オーバーリミット", e7: "ソーラーパネル", e8: "スライドターボ", e9: "エマージェンシーセル",
    rm: "じいちゃんの手巻き", rb: "海賊のゼンマイ", rt: "天狗のわらじ", rw: "竜の背びれ", re: "月のかけら", rd: "まぼろしの船体", rl: "灯台のひとみ", rg: "夢の大歯車",
  };
  for (const p of G.PARTS) { p.kind = p.jp; p.jp = NAME[p.id]; }
  G.part = (id) => G.PARTS.find(p => p.id === id);
  // 人と競う対戦で使うセッティング：お店で買える部品だけにする。オンライン対戦を作るときは、送る側でも受け取る側でも、必ずこれを通す
  G.fairSet = (set) => { const q = Object.assign({}, set, { parts: {} }), P = (set && set.parts) || {}; for (const k in P) { const p = G.part(P[k]); if (p && !p.solo && p.slot === k) q.parts[k] = P[k]; } return q; };
  // 調整：いつでもタダで -2〜+2 に動かせる。どれも、片方を上げると片方が下がる
  G.TUNES = [
    { id: "gear", jp: "ギア比", lo: "加速", hi: "最高速" }, { id: "susp", jp: "サスの硬さ", lo: "悪路", hi: "カーブ" }, { id: "bal", jp: "前後バランス", lo: "グリップ", hi: "ドリフト" },
    { id: "mass", jp: "おもり", lo: "軽くして、きびきび", hi: "重くして、押し切る" }, { id: "amp", jp: "電池の出力", lo: "長もち", hi: "一気に使う" },
  ];

  // ===== マシン：値段と、買えるようになるリーグ、駆動（2＝後輪駆動） =====
  G.STARTERS = [18, 19, 1, 0];
  // 並べる順：土台にした車の発売順（バトルの G.CAR_ORDER と同じ。実車のない特別版はその後ろ）。26〜31の新作は最後
  G.CAR_ORDER = [18, 19, 1, 0, 20, 2, 5, 7, 4, 3, 6, 8, 9, 21, 22, 23, 10, 24, 25, 11, 12, 16, 17, 13, 14, 15, 26, 27, 28, 29, 30, 31];
  const R2 = [1, 2, 19, 21, 24, 25], TIER = { 0: 0, 1: 0, 18: 0, 19: 0, 21: 0, 2: 0, 12: 1, 4: 1, 5: 1, 6: 1, 20: 1, 22: 1, 24: 1, 7: 2, 9: 2, 11: 2, 25: 2, 3: 2, 13: 2, 8: 2, 14: 3, 15: 3, 16: 3, 10: 3, 23: 3, 17: 3, 26: 1, 30: 2, 31: 2, 27: 3, 28: 3, 29: 3 };
  G.CAR_INFO = G.CARS.map((c, i) => ({ drive: R2.includes(i) ? 2 : 4, cls: c.durability <= 5 ? "軽" : c.durability >= 7 ? "重" : "中", lg: TIER[i], price: [2400, 4500, 8000, 13000][TIER[i]] + (i > 25 ? 1500 : 0) }));

  // ===== ライバル =====
  G.RIVALS = {
    sakura: { jp: "サクラ", car: 12, color: "#e07aa8", type: "run", hi: "はじめまして！ 私の後ろ、ついてこられる？", lose: "速い…！ 次は負けないからね", win: "まだまだだね。練習して、また来て" },
    tetsu: { jp: "テツ", car: 11, color: "#1a1b20", type: "smash", hi: "きれいに走る気はねえ。ぶつけてこい！", lose: "いい当たりだったぜ。先へ行きな", win: "軽い軽い！ 足まわりから鍛え直してこい" },
    nagisa: { jp: "ナギサ", car: 22, color: "#1f86bd", type: "hunt", hi: "最後の直線まで、ずっと後ろにいるわ", lose: "振り切られるなんて…見事ね", win: "後ろががら空きだったわよ" },
    himuro: { jp: "ヒムロ", car: 23, color: "#f2f2ef", type: "run", hi: "ここまで来た者は久しぶりだ。全員で相手をしよう", lose: "…負けた。今日から君がチャンピオンだ", win: "氷の上では、焦った方が負ける" },
    hayate: { jp: "ハヤテ", car: 10, color: "#d8322c", type: "run", hi: "坂も川もバンクも、全部おれの庭さ。追いつけるかな？", lose: "まいった！ 銀のボディは、あんたにこそ似合うよ", win: "風が見えてないね。もっと高い所を走ってみな" },
  };
  for (const k in G.RIVALS) G.RIVALS[k].key = k;

  // ===== リーグ =====
  //   race=通常レース time=タイムアタック drag=直線レース duel=一騎打ち final=決勝
  G.LEAGUES = [
    { jp: "ビギナーカップ", c: "#5d7a41", mul: 1, skill: 0.775, car: 0.96, mood: 0.65, ev: [["race", "garden1"], ["race", "beach1"], ["time", "garden2"], ["duel", "garden2", "sakura"]] },
    { jp: "ナイトカップ", c: "#2c4964", mul: 1.5, skill: 0.85, car: 0.98, mood: 0.9, ev: [["race", "gym1"], ["drag", "st_beach"], ["time", "gym2"], ["race", "garden2~night"], ["duel", "gym1", "tetsu"]] },
    { jp: "サンセットカップ", c: "#a4583c", mul: 2.1, skill: 0.915, car: 0.992, mood: 1.1, ev: [["race", "beach2~rain"], ["race", "gym2"], ["drag", "st_gym"], ["time", "snow1"], ["duel", "beach1", "nagisa"]] },
    { jp: "スノーグランプリ", c: "#50779c", mul: 2.8, skill: 0.95, car: 0.993, mood: 1.3, ev: [["race", "snow2~night"], ["drag", "st_snow~snow"], ["time", "snow2"], ["race", "gym1"], ["final", "snow1", "himuro"]] },
    // 4つのリーグを制覇したあとに開く。最後まで勝つと、金の車体色がもらえる
    { jp: "エクストラカップ", c: "#6a3f8c", extra: true, mul: 3.4, skill: 0.95, car: 0.977, mood: 1.35, ev: [["race", "room1~night"], ["drag", "st_site~rain"], ["time", "fest1"], ["race", "roof1_r~rain"], ["race", "fest2"], ["time", "room2_r"], ["drag", "st_roof~fog"], ["race", "site1_r~rain~night"], ["final", "fest2", "himuro"]] },
    // はじめから出られる、本編とは別の大会。4つめの数字は相手の強さ（0〜3＝上の4つのリーグ）。必ず末尾に置く（記録は番号で残している）。最後まで勝つと、銀の車体色がもらえる
    { jp: "チャレンジカップ", c: "#3f6f6a", side: true, ev: [["race", "oval1", null, 0], ["race", "river1", null, 0], ["time", "hill1", null, 1], ["drag", "st_stadium", null, 1], ["race", "hill1_r", null, 2], ["time", "river1_r", null, 2], ["race", "oval2_r", null, 3], ["race", "river1~rain", null, 3], ["final", "oval1~night", "hayate", 3]] },
    // 出場条件つきの大会。5つめが条件（下の G.meetRule）。相手も同じ条件の車で出てくる。最後まで勝つと、黒いメッキの車体色がもらえる
    { jp: "こだわりカップ", c: "#6b4a2a", side: true, rules: true, ev: [["race", "garden2", null, 0, { cls: "軽" }], ["race", "beach1", null, 0, { parts: 0 }], ["race", "site1", null, 1, { cls: "中" }], ["race", "gym2", null, 1, { drive: 2 }], ["time", "roof1", null, 1, { parts: 3 }], ["race", "river1", null, 2, { fam: "ワイバーン" }], ["drag", "st_stadium", null, 2, { cls: "重" }], ["race", "hill1", null, 3, { cost: 5000 }], ["race", "snow2~night", null, 3, { drive: 2, parts: 3 }], ["final", "fest2", null, 3, { one: 1, parts: 0 }]] },
  ];
  G.GOLD = "#d8a21c";                               // エクストラカップのごほうび：金の車体色
  G.SIDE_EASE = -0.025;                             // チャレンジカップの決勝のライバルを、本編の同じ強さより少しゆるめる
  G.RULE_EASE = 0.02;                              // こだわりカップの相手を、本編の同じ強さよりゆるめる分
  G.ONE_ERR = 0.35;                                // 決勝（同じ車どうし）の、相手の運転の荒さ
  G.ONE_SKILL = 0.93;                              // こだわりカップの決勝（同じ車どうし）の、相手の腕前
  G.SILVER = "#c9d0d8";                             // チャレンジカップのごほうび：銀の車体色
  G.CHROME = "#454a55";                             // こだわりカップのごほうび：黒いメッキの車体色
  // ===== 出場条件 =====
  //   cls=量級 drive=2（後輪駆動） fam=名前の仲間（G.FAM） … 車の条件     parts=付けられる部品の数 cost=付けている部品の合計額 … 部品の条件     one=全員があなたと同じ車
  G.FAM = { "ワイバーン": [5, 6, 7, 13, 14, 15, 24] };
  G.ruleCar = (R, id) => { const I = G.CAR_INFO[id]; return !R || (!R.cls || I.cls === R.cls) && (!R.drive || I.drive === R.drive) && (!R.fam || G.FAM[R.fam].includes(id)); };
  G.ruleText = (R) => [R.one ? "全員が同じマシン" : "", R.cls ? R.cls + "量級だけ" : "", R.drive ? "後輪駆動だけ" : "", R.fam ? `${R.fam}の名が付くマシンだけ` : "", R.parts === 0 ? "部品なし" : R.parts ? `部品は${R.parts}つまで` : "", R.cost ? `部品の合計${R.cost.toLocaleString()}Gまで` : ""].filter(Boolean).join("・");
  G.EVENT_JP = { race: "レース", time: "タイムアタック", drag: "直線レース", duel: "一騎打ち", final: "決勝" };
  G.PRIZE = [1200, 800, 500, 200];                 // 金・銀・銅・メダルなし
  // 標準のマシンが1周にかかる秒数（タイムアタックの目標のもと）
  G.PAR = { garden1: 35.8, garden2: 35.5, gym1: 36.2, gym2: 36.0, beach1: 38.1, beach2: 35.9, snow1: 37.7, snow2: 36.4, fest1: 36.5, room2_r: 39.2, hill1: 44.8, river1_r: 37.5, roof1: 35.4 };
  G.TT = [[1.02, 1.08, 1.17], [0.98, 1.04, 1.11], [0.945, 0.99, 1.06], [0.915, 0.96, 1.03], [0.905, 0.95, 1.02]];     // リーグごとの 金・銀・銅
})(typeof window !== "undefined" ? (window.GAME = window.GAME || {}) : globalThis.GAME);
