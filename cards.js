// 猜一猜 —— 给 3 岁孩子：看 3 条特征，猜是哪个东西（3 选 1）
// 单文件：图标 + 题库 + 出题 + 界面。main.js 只负责挂一个标签页和提供一个 LEGO_FX 音频接口。
window.LEGO_CARDS_DATA = (function () {
  const W = (inner) => '<svg viewBox="0 0 100 100" fill="none" stroke-linejoin="round" stroke-linecap="round">' + inner + '</svg>';
  const shadow = '<ellipse cx="50" cy="90" rx="31" ry="5" fill="#2b2b2b" opacity=".10"/>';
  const eye = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 4) + '" fill="' + (c || '#2b2b2b') + '"/>' +
    '<circle cx="' + (x + (r || 4) * 0.35) + '" cy="' + (y - (r || 4) * 0.4) + '" r="' + (r || 4) * 0.34 + '" fill="#fff"/>';

  // ---------- 特征图标 ----------
  // 每条特征 = 一张图 + 一句话。同一个图标可以被多个物品共用（"圆圆的"）。
  const ICONS = {
    oval:  W('<ellipse cx="50" cy="52" rx="25" ry="33" fill="#fff" stroke="#2b2b2b" stroke-width="6"/>'),
    round: W('<circle cx="50" cy="52" r="30" fill="#fff" stroke="#2b2b2b" stroke-width="6"/>' + shadow),
    long:  W('<rect x="10" y="40" width="80" height="24" rx="12" fill="#fff" stroke="#2b2b2b" stroke-width="6"/>' + shadow),
    red:W('<rect x="14" y="14" width="72" height="72" rx="18" fill="#e0342b"/>' +
             '<path d="M28 28c6-6 14-9 22-9" stroke="#fff" stroke-width="7" opacity=".4"/>'),
    yellow:W('<rect x="14" y="14" width="72" height="72" rx="18" fill="#f5cd2f"/>' +
             '<path d="M28 28c6-6 14-9 22-9" stroke="#fff" stroke-width="7" opacity=".4"/>'),
    green:W('<rect x="14" y="14" width="72" height="72" rx="18" fill="#3f9e4a"/>' +
             '<path d="M28 28c6-6 14-9 22-9" stroke="#fff" stroke-width="7" opacity=".4"/>'),
    orange:W('<rect x="14" y="14" width="72" height="72" rx="18" fill="#f08a1e"/>' +
             '<path d="M28 28c6-6 14-9 22-9" stroke="#fff" stroke-width="7" opacity=".4"/>'),
    white: W('<rect x="10" y="10" width="80" height="80" rx="20" fill="#4a5560"/>' +
             '<rect x="24" y="24" width="52" height="52" rx="12" fill="#fff"/>' +
             '<path d="M32 32h20" stroke="#dfe6ea" stroke-width="5"/>'),
    wheel: W('<circle cx="50" cy="50" r="31" fill="#2b2b2b"/><circle cx="50" cy="50" r="17" fill="#c8cfd6"/>' +
             '<circle cx="50" cy="50" r="5" fill="#6b7780"/>' + shadow),
    window:W('<rect x="14" y="18" width="72" height="64" rx="6" fill="#bfe3f7" stroke="#8a5a2b" stroke-width="7"/>' +
             '<path d="M50 18v64M14 50h72" stroke="#8a5a2b" stroke-width="7"/>' +
             '<path d="M20 24h24v20H20Z" fill="#fff" opacity=".45"/>'),
    legs:  W('<ellipse cx="46" cy="50" rx="30" ry="19" fill="#c98a4b"/>' +
             '<path d="M68 42c9-5 17 0 17 8 0 6-6 9-13 8" fill="#c98a4b"/>' +
             '<circle cx="79" cy="50" r="2.6" fill="#2b2b2b"/>' +
             '<path d="M20 38c-7-4-9-11-6-16 6 3 9 8 10 14Z" fill="#c98a4b"/>' +
             '<path d="M22 58v24M38 60v22M60 60v22M74 58v24" stroke="#a86f34" stroke-width="9"/>' +
             '<path d="M16 84h13M32 84h13M54 84h13M68 84h13" stroke="#a86f34" stroke-width="7"/>' + shadow),
    tail:  W('<ellipse cx="30" cy="60" rx="23" ry="25" fill="#c98a4b"/>' +
             '<path d="M20 82v10M40 82v10" stroke="#a86f34" stroke-width="11"/>' +
             '<path d="M48 38c14-9 26-6 33 4" stroke="#c98a4b" stroke-width="13"/>' +
             '<circle cx="82" cy="46" r="10" fill="#e8cfa8"/>' + shadow),
    wing:  W('<path d="M18 66C24 40 48 24 74 26c6 0 8 6 4 10-8 8-10 16-22 22-10 6-24 8-38 8Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M36 62c8-10 18-18 30-24M30 70c6-6 12-10 20-13" stroke="#9aa4ad" stroke-width="4"/>' +
             '<path d="M10 80h18M6 70h12" stroke="#9aa4ad" stroke-width="5"/>'),
    fur:   W('<path d="M50 20c8 0 13 6 15 11 7-3 13 2 13 9 0 4-2 7-5 9 5 2 7 7 5 12-2 6-9 8-14 7-2 6-8 10-14 10s-12-4-14-10c-5 1-12-1-14-7-2-5 0-10 5-12-3-2-5-5-5-9 0-7 6-12 13-9 2-5 7-11 15-11Z" fill="#fff"/>' +
             '<path d="M28 44l3 8M44 36l2 9M58 38l1 9M72 46l-3 8M34 60l3 7M62 60l-3 7" stroke="#c8cfd6" stroke-width="4"/>' + shadow),
    'ear-pointy': W('<path d="M18 58L14 18l26 18" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M82 58l4-40-26 18" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M18 58c0 19 14 30 32 30s32-11 32-30" fill="none" stroke="#2b2b2b" stroke-width="5"/>'),
    'ear-long': W('<path d="M34 62c-8-17-7-39 1-47 5-5 10 0 10 10 0 12-1 27 3 37Z" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M66 62c8-17 7-39-1-47-5-5-10 0-10 10 0 12 1 27-3 37Z" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M30 64c6 14 14 22 20 22s14-8 20-22" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>'),
    'ear-big': W('<ellipse cx="50" cy="50" rx="22" ry="30" fill="#b8c0c7" transform="rotate(-15 50 50)"/>' +
             '<path d="M44 26c12 4 17 16 15 28-2 10-8 16-14 18" stroke="#9aa4ad" stroke-width="5"/>'),
    smoke: W('<rect x="38" y="58" width="24" height="30" rx="5" fill="#e8422f"/>' +
             '<path d="M38 58h24" stroke="#b3241e" stroke-width="4"/>' +
             '<circle cx="50" cy="42" r="9" fill="#dfe6ea"/><circle cx="37" cy="30" r="7.5" fill="#dfe6ea"/><circle cx="58" cy="22" r="6" fill="#dfe6ea"/>'),
    sweet: W('<path d="M30 50c0-9 9-16 20-16s20 7 20 16-9 16-20 16-20-7-20-16Z" fill="#f08ebc"/>' +
             '<path d="M30 40l-15-9v38l15-9Z" fill="#f08ebc"/><path d="M70 40l15-9v38l-15-9Z" fill="#f08ebc"/>' +
             '<path d="M36 42c4-4 10-6 14-6" stroke="#fff" stroke-width="5" opacity=".6"/>'),
    trunk: W('<ellipse cx="56" cy="34" rx="25" ry="23" fill="#b8c0c7"/>' +
             '<ellipse cx="34" cy="38" rx="12" ry="17" fill="#9aa4ad"/>' +
             '<path d="M64 52c5 15 3 27-8 33-9 5-17-2-12-10" stroke="#b8c0c7" stroke-width="13"/>' +
             '<path d="M44 58c-2 7-7 9-10 7" stroke="#fff" stroke-width="5"/>' +
             eye(64, 28, 4.5) + shadow),
    water: W('<path d="M8 44c9-9 18-9 27 0s18 9 27 0 18-9 27 0" stroke="#3aa0d8" stroke-width="9"/>' +
             '<path d="M8 66c9-9 18-9 27 0s18 9 27 0 18-9 27 0" stroke="#3aa0d8" stroke-width="9"/>' +
             '<path d="M8 86c9-9 18-9 27 0s18 9 27 0 18-9 27 0" stroke="#3aa0d8" stroke-width="9" opacity=".55"/>'),
    fin:   W('<path d="M8 74c10-8 18-8 28 0s18 8 28 0 18-8 28 0" stroke="#3aa0d8" stroke-width="7"/>' +
             '<path d="M46 78c-4-24 6-46 22-56-2 18 2 38 8 56Z" fill="#5b6770"/>' +
             '<path d="M6 84c10-6 18-6 28 0" stroke="#3aa0d8" stroke-width="5" opacity=".5"/>'),
    seed:  W('<ellipse cx="30" cy="34" rx="11" ry="15" fill="#2b2b2b" transform="rotate(-18 30 34)"/>' +
             '<ellipse cx="58" cy="28" rx="11" ry="15" fill="#2b2b2b" transform="rotate(12 58 28)"/>' +
             '<ellipse cx="74" cy="58" rx="11" ry="15" fill="#2b2b2b" transform="rotate(-8 74 58)"/>' +
             '<ellipse cx="42" cy="66" rx="11" ry="15" fill="#2b2b2b" transform="rotate(16 42 66)"/>' +
             '<path d="M26 26c1-3 4-5 7-5M54 20c1-3 4-5 7-5" stroke="#fff" stroke-width="3" opacity=".7"/>'),
    leaf:  W('<path d="M24 76C24 44 52 24 84 22c3 28-21 56-50 56Z" fill="#3f9e4a"/>' +
             '<path d="M24 76L72 32M46 54l4 16M60 40l-2 16" stroke="#2c7233" stroke-width="4"/>' + shadow),
    stem:  W('<path d="M22 76h56" stroke="#a86f34" stroke-width="7" opacity=".3"/>' +
             '<path d="M50 76V22" stroke="#7a4a1e" stroke-width="10"/>' +
             '<path d="M50 38c7-6 13-7 17-4" stroke="#8a5a2b" stroke-width="5"/>'),
    peel:  W('<path d="M20 18c13 0 21 11 24 26 3 15 7 28 14 38" fill="#f5cd2f"/>' +
             '<path d="M80 18c-13 0-21 11-24 26-3 15-7 28-14 38" fill="#f5cd2f"/>' +
             '<path d="M50 42c9 9 12 22 10 38" fill="#fff3d6"/>' +
             '<path d="M22 22c4 0 8 4 10 10M78 22c-4 0-8 4-10 10" stroke="#c9a61a" stroke-width="4"/>'),
    shell: W('<path d="M18 66c0-26 14-42 32-42s32 16 32 42Z" fill="#fff3d6"/>' +
             '<path d="M24 62h52M30 50h40M38 38h24" stroke="#e3d4b4" stroke-width="4"/>' +
             '<path d="M18 66h64" stroke="#c8b18a" stroke-width="5"/>' + shadow),
    bark:  W('<path d="M20 38v24h14l16 14V24L34 38Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M64 36c7 8 7 20 0 28M74 28c13 13 13 32 0 44" stroke="#f08a1e" stroke-width="6"/>'),
    meow:  W('<path d="M20 38v24h14l16 14V24L34 38Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M64 36c7 8 7 20 0 28M74 28c13 13 13 32 0 44" stroke="#f08a1e" stroke-width="6"/>'),
    tweet: W('<path d="M20 38v24h14l16 14V24L34 38Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M64 36c7 8 7 20 0 28M74 28c13 13 13 32 0 44" stroke="#f08a1e" stroke-width="6"/>'),
    jump:  W('<path d="M8 84h84" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M14 78c4-20 12-20 16 0 4-20 12-20 16 0 4-20 12-20 16 0" stroke="#3aa0d8" stroke-width="6" stroke-dasharray="3 8"/>' +
             '<circle cx="30" cy="48" r="7.5" fill="#f08a1e"/>'),
    sail:  W('<path d="M48 14v70" stroke="#8a5a2b" stroke-width="7"/>' +
             '<path d="M52 18l24 36H52Z" fill="#fff" stroke="#9aa4ad" stroke-width="4"/>' +
             '<path d="M44 24L26 54h18Z" fill="#f3f7e4" stroke="#9aa4ad" stroke-width="4"/>'),
    quack: W('<path d="M20 38v24h14l16 14V24L34 38Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M64 36c7 8 7 20 0 28M74 28c13 13 13 32 0 44" stroke="#f08a1e" stroke-width="6"/>'),
    buzz:  W('<path d="M20 38v24h14l16 14V24L34 38Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M64 36c7 8 7 20 0 28M74 28c13 13 13 32 0 44" stroke="#f08a1e" stroke-width="6"/>'),
    stripe:W('<rect x="14" y="26" width="72" height="48" rx="10" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M26 74l16-48M44 74l16-48M62 74l16-48" stroke="#e0342b" stroke-width="8"/>'),
    bunch: W('<path d="M50 18v14" stroke="#7a4a1e" stroke-width="6"/>' +
             '<circle cx="38" cy="46" r="10" fill="#7b4bb7"/><circle cx="58" cy="44" r="10" fill="#7b4bb7"/>' +
             '<circle cx="30" cy="62" r="10" fill="#7b4bb7"/><circle cx="48" cy="60" r="10" fill="#7b4bb7"/>' +
             '<circle cx="66" cy="60" r="10" fill="#7b4bb7"/>' +
             '<circle cx="42" cy="76" r="10" fill="#7b4bb7"/>'),
    cold:  W('<path d="M50 12v76M20 31l60 38M80 31L20 69" stroke="#3aa0d8" stroke-width="6"/>' +
             '<path d="M50 24l-7 8M50 24l7 8M50 76l-7-8M50 76l7-8M28 40l10 3M28 60l10-3M72 40l-10 3M72 60l-10-3" stroke="#3aa0d8" stroke-width="5"/>'),
    fly:   W('<path d="M12 78c10-7 18-7 28 0s18 7 28 0 14-7 16 0" stroke="#c8cfd6" stroke-width="5"/>' +
             '<path d="M50 70V22M38 36l12-14 12 14" stroke="#3aa0d8" stroke-width="7"/>'),
    ladder:W('<path d="M32 10v80M68 10v80" stroke="#e0b06a" stroke-width="7"/>' +
             '<path d="M32 26h36M32 44h36M32 62h36M32 80h36" stroke="#e0b06a" stroke-width="6"/>'),
    helmet:W('<path d="M20 60c0-19 13-32 30-32s30 13 30 32v6H20Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M20 62h60" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M48 32v26" stroke="#2b2b2b" stroke-width="4"/>'),
    sharp: W('<path d="M50 10l15 42H35Z" fill="#fff3d6" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M50 10v16" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M26 66l-9 9M74 66l9 9M50 72v11" stroke="#f08a1e" stroke-width="5"/>'),
    write: W('<path d="M12 22h52v60H12Z" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M20 40h30M20 52h30M20 64h20" stroke="#9aa4ad" stroke-width="4"/>' +
             '<path d="M68 18l14 14-32 34-16 4 4-16Z" fill="#f5cd2f" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M68 18l14 14" stroke="#2b2b2b" stroke-width="4"/>'),
    eyes:  W('<ellipse cx="30" cy="52" rx="17" ry="13" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<circle cx="30" cy="52" r="6" fill="#2b2b2b"/>' +
             '<ellipse cx="70" cy="52" rx="17" ry="13" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<circle cx="70" cy="52" r="6" fill="#2b2b2b"/>'),
    back:  W('<path d="M28 86V20h14v66" fill="#c98a4b"/>' +
             '<path d="M42 26h30v10H42Z" fill="#c98a4b"/>'),
    basket:W('<path d="M30 54h40l-6 32H36Z" fill="#c98a4b" stroke="#7a4a1e" stroke-width="4"/>' +
             '<path d="M36 54c0-14 6-20 14-20s14 6 14 20" stroke="#8a5a2b" stroke-width="4"/>' +
             '<path d="M34 68h32M35 78h30" stroke="#8a5a2b" stroke-width="3"/>'),
    brim:  W('<path d="M14 56c10-6 26-8 42-6 15 2 24 8 26 14-18 8-48 8-68-8Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>'),
    fast:  W('<path d="M8 30h36M4 50h46M8 70h36" stroke="#f08a1e" stroke-width="10"/>' +
             '<path d="M62 24l24 26-24 26" stroke="#e0342b" stroke-width="10"/>'),
    rain:  W('<path d="M26 28l-9 22M52 20l-9 22M76 28l-9 22" stroke="#3aa0d8" stroke-width="10"/>' +
             '<path d="M18 62l-7 18M44 56l-7 18M68 62l-7 18" stroke="#3aa0d8" stroke-width="8" opacity=".65"/>'),
    handle:W('<path d="M18 44h48l8 46H10Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M20 44c0-12 10-20 22-20s22 8 22 20" stroke="#2b2b2b" stroke-width="6"/>' +
             '<path d="M18 58h48" stroke="#9aa4ad" stroke-width="5"/>' + shadow),
    roll:  W('<circle cx="46" cy="54" r="25" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M24 40a30 30 0 0 1 44-2" stroke="#3aa0d8" stroke-width="6" stroke-dasharray="3 8"/>' +
             '<path d="M62 28l11 9-13 7" stroke="#3aa0d8" stroke-width="6"/>' +
             '<path d="M36 46a14 14 0 0 1 18-4" stroke="#9aa4ad" stroke-width="4"/>'),
    candle:W('<rect x="42" y="36" width="16" height="48" rx="5" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M42 40h16" stroke="#e0342b" stroke-width="5"/>' +
             '<path d="M50 30c7-7 7-15 0-21-7 6-7 14 0 21Z" fill="#f5b31e"/><path d="M50 26c3-4 3-8 0-11-3 3-3 7 0 11Z" fill="#fff"/>'),
    pair:  W('<path d="M14 32h17c3 0 4 2 4 5v23c0 8-5 12-12 12s-12-4-12-12V37c0-3 1-5 3-5Z" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M35 40c6-3 10 1 9 7-1 5-5 7-9 6" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M16 72h16" stroke="#e08aa8" stroke-width="5"/>' +
             '<path d="M56 32h17c3 0 4 2 4 5v23c0 8-5 12-12 12s-12-4-12-12V37c0-3 1-5 3-5Z" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M77 40c6-3 10 1 9 7-1 5-5 7-9 6" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M58 72h16" stroke="#e08aa8" stroke-width="5"/>'),
    foot:  W('<circle cx="30" cy="24" r="7" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<circle cx="44" cy="19" r="7" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<circle cx="57" cy="20" r="6.5" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<circle cx="68" cy="25" r="6" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<circle cx="77" cy="33" r="5" fill="#fff" stroke="#2b2b2b" stroke-width="3.5"/>' +
             '<path d="M38 36c16 0 27 12 27 27 0 15-9 25-19 25s-17-8-17-21c0-11-7-19-7-23 0-5 6-8 16-8Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>'),
    head:  W('<path d="M64 16c-18-5-38 8-38 29 0 12 8 16 8 25v14h26V68c12-3 20-13 20-25 0-13-8-22-16-27Z" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M30 34c6-10 18-14 28-11" stroke="#7a4a1e" stroke-width="6"/>' +
             '<path d="M44 46c0-9 6-13 12-11" fill="#e8cfa8"/>' + eye(60, 44, 4)),
    sun:   W('<circle cx="50" cy="50" r="18" fill="#f5cd2f" stroke="#e0b52c" stroke-width="4"/>' +
             '<path d="M50 12v13M50 75v13M12 50h13M75 50h13M23 23l9 9M68 68l9 9M77 23l-9 9M32 68l-9 9" stroke="#f5cd2f" stroke-width="7"/>'),
    brush: W('<rect x="24" y="10" width="52" height="26" rx="8" fill="#fff" stroke="#2b2b2b" stroke-width="4"/>' +
             '<path d="M30 40v16M40 40v20M50 40v20M60 40v20M70 40v16" stroke="#3aa0d8" stroke-width="6"/>' +
             '<rect x="42" y="60" width="16" height="26" rx="6" fill="#3aa0d8"/>'),
    drop:  W('<path d="M50 14c16 20 25 32 25 44a25 25 0 0 1-50 0c0-12 9-24 25-44Z" fill="#3aa0d8"/>' +
             '<path d="M36 54c0 8 4 14 10 17" stroke="#fff" stroke-width="6" opacity=".5"/>'),
    bounce:W('<path d="M6 84h88" stroke="#2b2b2b" stroke-width="5"/>' +
             '<ellipse cx="28" cy="82" rx="15" ry="4" fill="#2b2b2b" opacity=".2"/>' +
             '<ellipse cx="28" cy="72" rx="14" ry="10" fill="#fff" stroke="#2b2b2b" stroke-width="4.5"/>' +
             '<circle cx="56" cy="40" r="13" fill="#fff" stroke="#2b2b2b" stroke-width="5"/>' +
             '<path d="M42 58c8-18 22-26 36-22" stroke="#3aa0d8" stroke-width="5" stroke-dasharray="3 8"/>' +
             '<path d="M84 26l8 8-11 5" stroke="#3aa0d8" stroke-width="5"/>')

  };

  // ---------- 24 个物品 ----------
  const ART = {
    // 动物
    dog: W('<path d="M24 28c-9 4-11 18-6 30 3 8 10 10 14 4l6-14" fill="#8d5a2b"/>' +
           '<path d="M74 26c10 3 12 17 7 30-3 8-10 11-14 5l-5-14" fill="#8d5a2b"/>' +
           '<path d="M50 18c-16 0-27 13-27 28s11 30 27 30 27-15 27-30S66 18 50 18Z" fill="#c98a4b"/>' +
           '<path d="M50 30c-9 0-15 7-15 15 0 9 7 16 15 16s15-7 15-16c0-8-6-15-15-15Z" fill="#e8cfa8"/>' +
           eye(41, 40, 4.5) + eye(59, 40, 4.5) +
           '<ellipse cx="50" cy="46" rx="6" ry="5" fill="#2b2b2b"/>' +
           '<path d="M50 51v5M50 56c-3 4-8 4-10 0M50 56c3 4 8 4 10 0" stroke="#8d5a2b" stroke-width="3.5"/>' +
           '<path d="M46 62c2 5 6 5 8 0" fill="#e0607a"/>' + shadow),
    cat: W('<path d="M26 34L20 12l20 12" fill="#9aa4ad"/><path d="M24 30l-2-12 11 8" fill="#f0b9b9"/>' +
           '<path d="M74 34l6-22-20 12" fill="#9aa4ad"/><path d="M76 30l2-12-11 8" fill="#f0b9b9"/>' +
           '<path d="M50 20c-16 0-28 13-28 28s12 28 28 28 28-13 28-28S66 20 50 20Z" fill="#b8c0c7"/>' +
           '<ellipse cx="50" cy="62" rx="16" ry="12" fill="#e9eef1"/>' +
           '<ellipse cx="42" cy="44" rx="6" ry="8" fill="#8ecf6b"/><ellipse cx="58" cy="44" rx="6" ry="8" fill="#8ecf6b"/>' +
           '<ellipse cx="42" cy="44" rx="2" ry="7" fill="#2b2b2b"/><ellipse cx="58" cy="44" rx="2" ry="7" fill="#2b2b2b"/>' +
           '<path d="M47 55h6l-3 4Z" fill="#e0607a"/>' +
           '<path d="M50 59v3M50 62c-3 3-7 3-9 0M50 62c3 3 7 3 9 0" stroke="#6b7780" stroke-width="3"/>' +
           '<path d="M20 54H6M20 62H6M80 54h14M80 62h14" stroke="#6b7780" stroke-width="3.5"/>' + shadow),
    elephant: W('<path d="M30 76V50c0-16 12-28 28-28s28 12 28 28v26" fill="#b8c0c7"/>' +
           '<path d="M22 40c-10 2-14 14-12 26 2 10 10 14 16 10l2-8" fill="#9aa4ad"/>' +
           '<path d="M56 26c12 0 18 10 18 22 0 6-2 10-6 12" fill="#d5dbe0"/>' +
           '<path d="M46 48c-8 12-10 26-2 34 8 8 20 2 16-10-2-6-6-8-8-10" stroke="#b8c0c7" stroke-width="14"/>' +
           eye(46, 40, 4.5) +
           '<path d="M58 64c6 0 10-4 10-10" stroke="#9aa4ad" stroke-width="4"/>' +
           '<path d="M30 76v10M44 76v10M66 76v10M80 76v10" stroke="#9aa4ad" stroke-width="12"/>' + shadow),
    fish: W('<path d="M10 52c12-18 34-26 54-20 12 4 18 12 18 20s-6 16-18 20c-20 6-42-2-54-20Z" fill="#f08a1e"/>' +
           '<path d="M74 46l18-14v36L74 58Z" fill="#e07f1a"/>' +
           '<path d="M36 32c2-10 10-16 16-14 5 2 5 9 3 16" fill="#e07f1a"/>' +
           '<path d="M46 70c-6 2-10 0-12-4" fill="#e07f1a"/>' +
           '<path d="M50 34c-4 10-4 26 0 36M60 36c-3 8-3 22 0 30" stroke="#d9761a" stroke-width="3"/>' +
           eye(34, 46, 5, '#fff') + '<circle cx="34" cy="46" r="6" fill="#fff"/><circle cx="34" cy="46" r="3" fill="#2b2b2b"/>' +
           '<path d="M40 62c4 4 10 6 16 5" stroke="#fff" stroke-width="3" opacity=".5"/>' + shadow),
    bird: W('<path d="M26 58c0-16 12-28 28-28s28 12 28 28-12 26-28 26-28-10-28-26Z" fill="#3aa0d8"/>' +
           '<path d="M40 50c12-4 22 4 22 16-12 4-22-2-26-8Z" fill="#2a86bb"/>' +
           '<path d="M26 62l-16 12 20 4" fill="#2a86bb"/>' +
           '<path d="M68 34c8-6 16-2 16 6 0 6-6 10-14 8Z" fill="#f5b31e"/>' +
           eye(58, 42, 4.5) +
           '<path d="M40 84v8M60 84v8" stroke="#e0a11c" stroke-width="4"/>' +
           '<path d="M34 92h12M54 92h12" stroke="#e0a11c" stroke-width="4"/>' + shadow),
    rabbit: W('<path d="M32 40c-8-16-6-32 2-34 7-2 12 12 12 28" fill="#fff" stroke="#dcd3c4" stroke-width="3"/>' +
           '<path d="M68 40c8-16 6-32-2-34-7-2-12 12-12 28" fill="#fff" stroke="#dcd3c4" stroke-width="3"/>' +
           '<ellipse cx="38" cy="26" rx="5" ry="14" fill="#f0b9b9"/><ellipse cx="62" cy="26" rx="5" ry="14" fill="#f0b9b9"/>' +
           '<ellipse cx="50" cy="66" rx="24" ry="22" fill="#fff"/>' +
           '<ellipse cx="50" cy="48" rx="20" ry="18" fill="#fff"/>' +
           eye(43, 46, 4.5) + eye(57, 46, 4.5) +
           '<path d="M47 55h6l-3 4Z" fill="#e0607a"/>' +
           '<path d="M50 59v3M50 62c-3 3-6 3-8 0M50 62c3 3 6 3 8 0" stroke="#c8bfae" stroke-width="3"/>' +
           '<circle cx="28" cy="76" r="8" fill="#fff"/>' + shadow),
    duck: W('<ellipse cx="46" cy="62" rx="30" ry="19" fill="#f5cd2f"/>' +
           '<path d="M30 52c9-7 18-4 19 5-9 6-18 3-19-5Z" fill="#e0b52c"/>' +
           '<circle cx="70" cy="40" r="16" fill="#f5cd2f"/>' +
           '<path d="M84 37c9-2 13 2 13 6s-5 6-13 5Z" fill="#f08a1e"/>' +
           '<circle cx="76" cy="36" r="3" fill="#2b2b2b"/>' +
           '<path d="M38 78v8M58 78v8" stroke="#f08a1e" stroke-width="5"/>' +
           '<path d="M32 86h12M52 86h12" stroke="#f08a1e" stroke-width="5"/>' + shadow),
    turtle: W('<ellipse cx="52" cy="58" rx="31" ry="23" fill="#3f9e4a"/>' +
           '<path d="M40 40c0 10 24 10 24 0M34 60h36M40 74c0-8 24-8 24 0" stroke="#2c7233" stroke-width="3"/>' +
           '<path d="M52 35v46M36 58h32" stroke="#2c7233" stroke-width="3"/>' +
           '<circle cx="20" cy="58" r="11" fill="#8fd07f"/>' +
           '<circle cx="16" cy="54" r="2.6" fill="#2b2b2b"/>' +
           '<path d="M32 78v10M50 80v8M68 78v10M24 84h8M46 86h8M64 84h8" stroke="#8fd07f" stroke-width="8"/>' + shadow),
    bee:  W('<ellipse cx="48" cy="56" rx="24" ry="17" fill="#f5cd2f"/>' +
           '<path d="M44 40v32M56 39v34" stroke="#2b2b2b" stroke-width="6"/>' +
           '<ellipse cx="38" cy="32" rx="19" ry="13" fill="#e8f4fd" stroke="#bfe3f7" stroke-width="3" transform="rotate(-24 38 32)"/>' +
           '<ellipse cx="60" cy="30" rx="19" ry="13" fill="#e8f4fd" stroke="#bfe3f7" stroke-width="3" transform="rotate(20 60 30)"/>' +
           '<circle cx="24" cy="54" r="9" fill="#2b2b2b"/>' +
           '<circle cx="21" cy="51" r="2.4" fill="#fff"/>' +
           '<path d="M24 44c-4-8-2-13 3-15M30 46c-2-8 3-12 7-13" stroke="#2b2b2b" stroke-width="3"/>' +
           '<path d="M72 56l9 3-9 4Z" fill="#2b2b2b"/>' + shadow),
    strawberry: W('<path d="M50 34c16 0 28 12 28 26 0 16-14 30-28 30S22 76 22 60c0-14 12-26 28-26Z" fill="#e0342b"/>' +
           '<path d="M28 34c6-11 15-15 22-15s16 4 22 15c-8 4-16 2-22-2-6 4-14 6-22 2Z" fill="#3f9e4a"/>' +
           '<path d="M50 20v-7" stroke="#3f9e4a" stroke-width="5"/>' +
           '<ellipse cx="38" cy="54" rx="2.6" ry="4" fill="#f5cd2f"/><ellipse cx="52" cy="48" rx="2.6" ry="4" fill="#f5cd2f"/>' +
           '<ellipse cx="64" cy="56" rx="2.6" ry="4" fill="#f5cd2f"/><ellipse cx="44" cy="68" rx="2.6" ry="4" fill="#f5cd2f"/>' +
           '<ellipse cx="58" cy="70" rx="2.6" ry="4" fill="#f5cd2f"/>' +
           '<ellipse cx="34" cy="44" rx="5" ry="7" fill="#fff" opacity=".35"/>' + shadow),
    grapes: W('<path d="M50 20v12" stroke="#7a4a1e" stroke-width="6"/>' +
           '<path d="M50 26c8-8 16-9 22-6-4 9-13 12-22 6Z" fill="#3f9e4a"/>' +
           '<circle cx="40" cy="44" r="10" fill="#7b4bb7"/><circle cx="58" cy="42" r="10" fill="#7b4bb7"/>' +
           '<circle cx="32" cy="60" r="10" fill="#7b4bb7"/><circle cx="49" cy="58" r="10" fill="#7b4bb7"/>' +
           '<circle cx="66" cy="58" r="10" fill="#7b4bb7"/><circle cx="43" cy="74" r="10" fill="#7b4bb7"/>' +
           '<circle cx="57" cy="74" r="10" fill="#7b4bb7"/>' +
           '<circle cx="36" cy="41" r="3" fill="#fff" opacity=".45"/><circle cx="54" cy="39" r="3" fill="#fff" opacity=".45"/>' + shadow),
    icecream: W('<path d="M34 54h32l-16 34Z" fill="#e0b06a" stroke="#c08a40" stroke-width="3"/>' +
           '<path d="M38 62h24M41 70h18" stroke="#c08a40" stroke-width="3"/>' +
           '<circle cx="50" cy="44" r="18" fill="#f08ebc"/>' +
           '<circle cx="50" cy="26" r="13" fill="#fff3d6"/>' +
           '<circle cx="50" cy="14" r="5" fill="#e0342b"/>' +
           '<path d="M40 36c2-4 6-6 9-6" stroke="#fff" stroke-width="4" opacity=".6"/>' + shadow),
    balloon: W('<path d="M50 8c17 0 27 15 27 29 0 15-11 25-27 25S23 52 23 37C23 23 33 8 50 8Z" fill="#e0342b"/>' +
           '<path d="M50 8c-9 6-13 17-13 29s4 21 13 25" stroke="#f5cd2f" stroke-width="7" fill="none"/>' +
           '<path d="M50 62v8M42 62c0 6 2 8 8 8s8-2 8-8" stroke="#8a5a2b" stroke-width="3"/>' +
           '<path d="M38 74h24l-4 16H42Z" fill="#c98a4b" stroke="#7a4a1e" stroke-width="3"/>' +
           '<path d="M42 80h16M41 86h18" stroke="#7a4a1e" stroke-width="3"/>' + shadow),
    firetruck: W('<rect x="8" y="44" width="56" height="24" rx="6" fill="#e8422f"/>' +
           '<path d="M64 44h16c6 0 10 4 10 10v14H64Z" fill="#c93a2a"/>' +
           '<rect x="68" y="48" width="15" height="11" rx="2" fill="#bfe3f7"/>' +
           '<path d="M16 38h46M22 28v10M34 28v10M46 28v10M56 28v10" stroke="#c8cfd6" stroke-width="4"/>' +
           '<circle cx="28" cy="72" r="10" fill="#2b2b2b"/><circle cx="28" cy="72" r="4" fill="#c8cfd6"/>' +
           '<circle cx="72" cy="72" r="10" fill="#2b2b2b"/><circle cx="72" cy="72" r="4" fill="#c8cfd6"/>' +
           '<path d="M10 56h46" stroke="#b3241e" stroke-width="3"/>' + shadow),
    motorcycle: W('<circle cx="26" cy="68" r="17" fill="none" stroke="#2b2b2b" stroke-width="6"/>' +
           '<circle cx="76" cy="68" r="17" fill="none" stroke="#2b2b2b" stroke-width="6"/>' +
           '<path d="M26 68l16-20h20l14 20" stroke="#e8422f" stroke-width="7"/>' +
           '<path d="M40 46h20l4-9H44Z" fill="#2b2b2b"/>' +
           '<path d="M64 38l12-8" stroke="#9aa4ad" stroke-width="6"/>' +
           '<path d="M46 60h16" stroke="#2b2b2b" stroke-width="5"/>' +
           '<rect x="44" y="52" width="16" height="12" rx="3" fill="#5b6770"/>' +
           '<path d="M60 62h14l4 5" stroke="#9aa4ad" stroke-width="5"/>' +
           '<circle cx="62" cy="44" r="4" fill="#f5cd2f"/>' + shadow),
    chair: W('<path d="M26 54V22h12v32" fill="#c98a4b"/>' +
           '<path d="M38 24h32v9H38Z" fill="#c98a4b"/>' +
           '<rect x="20" y="52" width="60" height="10" rx="4" fill="#c98a4b"/>' +
           '<path d="M26 62v26M74 62v26" stroke="#a86f34" stroke-width="8"/>' +
           '<path d="M20 88h12M68 88h12" stroke="#a86f34" stroke-width="7"/>' +
           '<path d="M20 52c0-6 4-9 10-9" stroke="#e8cfa8" stroke-width="4"/>' + shadow),
    pencil: W('<rect x="42" y="18" width="16" height="48" fill="#f5cd2f"/>' +
           '<path d="M42 66h16l-8 18Z" fill="#fff3d6"/>' +
           '<path d="M48 76h4l-2 8Z" fill="#2b2b2b"/>' +
           '<rect x="42" y="12" width="16" height="8" rx="3" fill="#f08ebc"/>' +
           '<path d="M42 30h16M42 46h16" stroke="#d9b120" stroke-width="3"/>' + shadow),
    glasses: W('<circle cx="30" cy="52" r="16" fill="#bfe3f7" stroke="#2b2b2b" stroke-width="5"/>' +
           '<circle cx="70" cy="52" r="16" fill="#bfe3f7" stroke="#2b2b2b" stroke-width="5"/>' +
           '<path d="M46 51h8" stroke="#2b2b2b" stroke-width="5"/>' +
           '<path d="M14 44l-6-6M86 44l6-6" stroke="#2b2b2b" stroke-width="5"/>' +
           '<path d="M24 44c3-4 8-6 12-5" stroke="#fff" stroke-width="3" opacity=".7"/>' + shadow),
    // 吃的
    apple: W('<path d="M50 32c-6-5-14-5-20 1-8 8-8 23-2 33 5 9 13 16 19 16 3 0 2-2 3-2s0 2 3 2c6 0 14-7 19-16 6-10 6-25-2-33-6-6-14-6-20-1Z" fill="#e0342b"/>' +
           '<path d="M70 32c8 8 8 23 2 33-5 9-13 16-19 16-3 0-2-2-3-2" fill="none" stroke="#b3241e" stroke-width="3"/>' +
           '<ellipse cx="36" cy="46" rx="7" ry="11" fill="#fff" opacity=".38" transform="rotate(-22 36 46)"/>' +
           '<path d="M50 32V20" stroke="#7a4a1e" stroke-width="6"/>' +
           '<path d="M51 26c6-8 14-10 20-7-4 9-13 12-20 7Z" fill="#3f9e4a"/>' + shadow),
    banana: W('<path d="M22 26c2 27 17 48 44 54 11 2 16-5 10-9-21-9-34-24-40-46-2-7-14-7-14 1Z" fill="#f5cd2f"/>' +
           '<path d="M26 24c6 24 20 40 42 50" stroke="#d9b120" stroke-width="4"/>' +
           '<path d="M22 26c0-5 5-7 9-6" stroke="#a9822a" stroke-width="5"/>' +
           '<path d="M76 80c4 0 5-3 0-5" stroke="#a9822a" stroke-width="5"/>' + shadow),
    watermelon: W('<path d="M12 30h76c0 24-17 44-38 44S12 54 12 30Z" fill="#3f9e4a"/>' +
           '<path d="M18 34h64c0 20-14 38-32 38S18 54 18 34Z" fill="#f3f7e4"/>' +
           '<path d="M23 37h54c0 16-12 30-27 30S23 53 23 37Z" fill="#e8443c"/>' +
           '<ellipse cx="34" cy="46" rx="3" ry="4.5" fill="#2b2b2b"/><ellipse cx="48" cy="42" rx="3" ry="4.5" fill="#2b2b2b"/>' +
           '<ellipse cx="62" cy="46" rx="3" ry="4.5" fill="#2b2b2b"/><ellipse cx="42" cy="56" rx="3" ry="4.5" fill="#2b2b2b"/>' +
           '<ellipse cx="56" cy="56" rx="3" ry="4.5" fill="#2b2b2b"/>' + shadow),
    carrot: W('<path d="M38 40h24l-6 42c-1 6-11 6-12 0Z" fill="#f08a1e"/>' +
           '<path d="M44 52l4 1M47 64l5 1M50 76l4 1" stroke="#d9761a" stroke-width="3.5"/>' +
           '<path d="M38 40c-10-14-10-24-4-28 8 6 12 16 10 28Z" fill="#3f9e4a"/>' +
           '<path d="M50 40c-2-18 4-28 12-30 2 10-2 22-8 30Z" fill="#4caf50"/>' +
           '<path d="M62 40c8-12 16-16 22-12-6 10-14 14-20 16Z" fill="#3f9e4a"/>' + shadow),
    egg: W('<path d="M50 12c13 0 24 20 24 36S62 84 50 84 26 64 26 48 37 12 50 12Z" fill="#fdf6e3"/>' +
           '<path d="M50 12c13 0 24 20 24 36S62 84 50 84" fill="none" stroke="#e3d4b4" stroke-width="3"/>' +
           '<ellipse cx="40" cy="40" rx="6" ry="9" fill="#fff" opacity=".9"/>' + shadow),
    cake: W('<rect x="16" y="56" width="68" height="26" rx="7" fill="#f08ebc"/>' +
           '<path d="M16 62h68" stroke="#e07aa6" stroke-width="3"/>' +
           '<path d="M24 56c0-6 6-10 12-10s10 4 12-2c2-6 8-6 10 0s6 2 12 2 12 4 12 10" fill="#fff"/>' +
           '<rect x="30" y="42" width="40" height="16" rx="6" fill="#f7b3cd"/>' +
           '<path d="M30 48h40" stroke="#fff" stroke-width="4"/>' +
           '<rect x="47" y="22" width="6" height="20" rx="3" fill="#fff" stroke="#e3d4b4" stroke-width="2"/>' +
           '<path d="M50 18c5-5 5-11 0-15-5 4-5 10 0 15Z" fill="#f5b31e"/>' + shadow),
    // 车和船
    car: W('<path d="M8 70l2-14c1-7 7-11 14-11h8l11-11h18c8 0 14 5 17 12l4 9c2 5-1 9-6 9H14c-4 0-6-2-6-4Z" fill="#e8422f"/>' +
           '<path d="M44 44h11l9-9H52Z" fill="#bfe3f7"/><path d="M60 35h8c5 0 8 3 10 7l2 5H62Z" fill="#bfe3f7"/>' +
           '<path d="M16 56h60" stroke="#b3241e" stroke-width="3"/>' +
           '<circle cx="30" cy="72" r="11" fill="#2b2b2b"/><circle cx="30" cy="72" r="5" fill="#c8cfd6"/>' +
           '<circle cx="68" cy="72" r="11" fill="#2b2b2b"/><circle cx="68" cy="72" r="5" fill="#c8cfd6"/>' +
           '<path d="M10 56h8" stroke="#f5cd2f" stroke-width="5"/>' + shadow),
    bus: W('<path d="M10 36c0-5 4-8 9-8h62c5 0 9 3 9 8v34c0 4-3 6-7 6H17c-4 0-7-2-7-6Z" fill="#f5cd2f"/>' +
           '<rect x="16" y="36" width="20" height="18" rx="3" fill="#bfe3f7"/>' +
           '<rect x="40" y="36" width="20" height="18" rx="3" fill="#bfe3f7"/>' +
           '<rect x="64" y="36" width="18" height="18" rx="3" fill="#bfe3f7"/>' +
           '<rect x="64" y="58" width="16" height="18" rx="3" fill="#8fc6de"/>' +
           '<path d="M10 58h48" stroke="#d9b120" stroke-width="4"/>' +
           '<circle cx="28" cy="76" r="9" fill="#2b2b2b"/><circle cx="28" cy="76" r="4" fill="#c8cfd6"/>' +
           '<circle cx="66" cy="76" r="9" fill="#2b2b2b"/><circle cx="66" cy="76" r="4" fill="#c8cfd6"/>' +
           '<path d="M14 44h4" stroke="#fff" stroke-width="4"/>' + shadow),
    plane: W('<path d="M70 46l16-28h10l-8 28Z" fill="#3aa0d8"/>' +
           '<path d="M40 58l-14 28h18l16-28Z" fill="#3aa0d8"/>' +
           '<path d="M12 55c0-8 7-12 18-12h34c9 0 14 4 16 10l-3 6c-3 4-9 6-16 6H30c-11 0-18-3-18-10Z" fill="#eef3f7" stroke="#9aa4ad" stroke-width="3"/>' +
           '<path d="M14 48h12l-2 7H13Z" fill="#3aa0d8"/>' +
           '<circle cx="38" cy="55" r="3.6" fill="#bfe3f7"/><circle cx="49" cy="55" r="3.6" fill="#bfe3f7"/>' +
           '<circle cx="60" cy="55" r="3.6" fill="#bfe3f7"/>' +
           '<path d="M26 70l10-12M36 70l10-12" stroke="#2f6d8f" stroke-width="4"/>' + shadow),
    train: W('<path d="M6 84h88" stroke="#6b7780" stroke-width="5"/>' +
           '<path d="M12 80l3-26c1-6 5-9 11-9h20l8 8h22c5 0 8 4 8 9v18Z" fill="#e8422f"/>' +
           '<path d="M58 45h18c4 0 6 3 6 7v16H58Z" fill="#c93a2a"/>' +
           '<rect x="60" y="50" width="16" height="12" rx="2" fill="#bfe3f7"/>' +
           '<rect x="18" y="38" width="10" height="16" rx="3" fill="#2b2b2b"/>' +
           '<rect x="32" y="42" width="18" height="14" rx="2" fill="#bfe3f7"/>' +
           '<path d="M26 34c-4-6 2-10 0-16M18 30c-4-4 0-8-1-12" stroke="#c8cfd6" stroke-width="4"/>' +
           '<circle cx="22" cy="74" r="8" fill="#2b2b2b"/><circle cx="42" cy="74" r="8" fill="#2b2b2b"/>' +
           '<circle cx="70" cy="74" r="8" fill="#2b2b2b"/>' +
           '<circle cx="22" cy="74" r="3" fill="#c8cfd6"/><circle cx="42" cy="74" r="3" fill="#c8cfd6"/><circle cx="70" cy="74" r="3" fill="#c8cfd6"/>' + shadow),
    bike: W('<circle cx="24" cy="62" r="19" fill="none" stroke="#2b2b2b" stroke-width="5"/>' +
           '<circle cx="76" cy="62" r="19" fill="none" stroke="#2b2b2b" stroke-width="5"/>' +
           '<path d="M24 62h52M24 62l16-30h20M76 62L62 32M40 32h22" stroke="#e8422f" stroke-width="5"/>' +
           '<path d="M56 32l-6-10h14" stroke="#2b2b2b" stroke-width="5"/>' +
           '<path d="M34 28c4-3 8-3 10 0" stroke="#2b2b2b" stroke-width="6"/>' +
           '<circle cx="38" cy="62" r="6" fill="none" stroke="#2b2b2b" stroke-width="4"/>' + shadow),
    ship: W('<path d="M40 60V22" stroke="#8a5a2b" stroke-width="5"/>' +
           '<path d="M42 24l26 30H42Z" fill="#fff" stroke="#cfd8de" stroke-width="3"/>' +
           '<path d="M38 30l-18 24h18Z" fill="#f3f7e4" stroke="#cfd8de" stroke-width="3"/>' +
           '<path d="M10 58h80l-12 26H22Z" fill="#2f6d8f"/>' +
           '<path d="M10 58h80" stroke="#fff" stroke-width="5"/>' +
           '<circle cx="30" cy="70" r="4" fill="#bfe3f7"/><circle cx="44" cy="70" r="4" fill="#bfe3f7"/><circle cx="58" cy="70" r="4" fill="#bfe3f7"/>' +
           '<path d="M4 90c8-6 14-6 22 0s14 6 22 0 14-6 22 0 14 6 22 0" stroke="#3aa0d8" stroke-width="5"/>' + shadow),
    // 日用品
    umbrella: W('<path d="M14 56C14 32 30 16 50 16s36 16 36 40c-5-6-11-6-16 0-5-6-11-6-16 0-5-6-11-6-16 0-5-6-11-6-16 0Z" fill="#e0342b"/>' +
           '<path d="M14 56c5-6 11-6 16 0 5-6 11-6 16 0 5-6 11-6 16 0 5-6 11-6 16 0" fill="#c92b22" opacity=".55"/>' +
           '<path d="M50 16v40" stroke="#b3241e" stroke-width="3"/>' +
           '<path d="M50 16c-8 0-14 6-16 14" stroke="#f5cd2f" stroke-width="4" fill="none"/>' +
           '<path d="M50 56v24c0 10 14 12 16 2" stroke="#7a4a1e" stroke-width="6"/>' +
           '<circle cx="50" cy="15" r="4" fill="#7a4a1e"/>' + shadow),
    toothbrush: W('<path d="M44 34h10l6 46c1 6-4 8-9 8h-4c-5 0-9-3-9-8Z" fill="#3aa0d8"/>' +
           '<rect x="34" y="12" width="30" height="24" rx="6" fill="#fff" stroke="#9aa4ad" stroke-width="3"/>' +
           '<path d="M38 16v10M44 16v12M50 16v12M56 16v10" stroke="#3aa0d8" stroke-width="4"/>' +
           '<path d="M42 56h14" stroke="#fff" stroke-width="4" opacity=".7"/>' +
           '<path d="M42 66h14" stroke="#fff" stroke-width="4" opacity=".7"/>' + shadow),
    cup: W('<path d="M20 34h44v30c0 10-9 16-22 16s-22-6-22-16Z" fill="#fff" stroke="#9aa4ad" stroke-width="3"/>' +
           '<path d="M64 42h6c8 0 10 16 0 18h-6" fill="none" stroke="#9aa4ad" stroke-width="5"/>' +
           '<ellipse cx="42" cy="34" rx="22" ry="6" fill="#e6eef3"/>' +
           '<path d="M22 40c12 6 28 6 40 0" fill="#a8642a" opacity=".9"/>' +
           '<path d="M24 44h36" stroke="#fff" stroke-width="3" opacity=".5"/>' +
           '<path d="M30 20c-3-6 3-8 1-13M46 20c-3-6 3-8 1-13" stroke="#c8cfd6" stroke-width="4"/>' + shadow),
    shoe: W('<path d="M12 74c0-5 4-8 9-9l12-3 7-11c3-4 9-2 10 4l2 10 15 4c8 2 12 6 12 11 0 3-2 4-5 4H17c-4 0-5-2-5-10Z" fill="#e8422f"/>' +
           '<path d="M12 76h76c2 0 3 3 2 6-1 3-3 4-6 4H17c-4 0-5-4-5-10Z" fill="#fff" stroke="#d8cfc0" stroke-width="2"/>' +
           '<ellipse cx="52" cy="52" rx="9" ry="4" fill="#b3241e"/>' +
           '<path d="M36 62c6 2 10 5 12 9M44 58c5 2 9 5 11 9" stroke="#fff" stroke-width="4"/>' +
           '<path d="M14 72c1-6 5-9 11-11" stroke="#b3241e" stroke-width="3"/>' +
           '<path d="M78 60c3 2 4 6 4 10" stroke="#fff" stroke-width="4"/>' + shadow),
    ball: W('<circle cx="50" cy="52" r="32" fill="#fff" stroke="#dcd3c4" stroke-width="3"/>' +
           '<path d="M50 20c-14 8-20 22-20 32s6 24 20 32" fill="#e0342b"/>' +
           '<path d="M50 20c14 8 20 22 20 32s-6 24-20 32" fill="#3aa0d8"/>' +
           '<path d="M50 20c8 10 8 54 0 64" fill="#f5cd2f" opacity=".95"/>' +
           '<ellipse cx="34" cy="34" rx="7" ry="5" fill="#fff" opacity=".6" transform="rotate(-30 34 34)"/>' + shadow),
    hat: W('<path d="M24 58c0-20 10-34 26-34s26 14 26 34Z" fill="#3aa0d8"/>' +
           '<path d="M24 52h52" stroke="#fff" stroke-width="8"/>' +
           '<ellipse cx="50" cy="58" rx="36" ry="10" fill="#2a86bb"/>' +
           '<ellipse cx="50" cy="55" rx="36" ry="10" fill="#3aa0d8"/>' +
           '<circle cx="50" cy="24" r="5" fill="#2a86bb"/>' +
           '<path d="M28 46c2-14 10-22 20-22" stroke="#fff" stroke-width="4" opacity=".45"/>' + shadow)
  };

  // ---------- 特征词（图和话分开：同一个图标在不同物品上说法不同） ----------
  const FEATS = {
    oval:   ['椭圆形的', 'oval'],
    round:  ['圆圆的', 'round'],
    long:   ['长长的', 'long'],
    red:    ['红色的', 'red'],
    yellow: ['黄色的', 'yellow'],
    green:  ['绿色的', 'green'],
    orange: ['橙色的', 'orange'],
    white:  ['白色的', 'white'],
    wheel:  ['有轮子', 'it has wheels'],
    window: ['有窗户', 'it has windows'],
    legs:   ['四条腿', 'four legs'],
    tail:   ['有尾巴', 'a tail'],
    wing:   ['会飞', 'it flies'],
    fur:    ['毛茸茸的', 'fluffy'],
    'ear-pointy': ['尖尖的耳朵', 'pointy ears'],
    'ear-long': ['长耳朵', 'long ears'],
    trunk:  ['有长鼻子', 'a long trunk'],
    'ear-big': ['大耳朵', 'big ears'],
    smoke:  ['会冒烟', 'it makes smoke'],
    sweet:  ['甜甜的', 'it is sweet'],
    water:  ['在水里', 'it is in the water'],
    fin:    ['有鳍', 'fins'],
    seed:   ['有籽', 'seeds inside'],
    leaf:   ['有叶子', 'green leaves'],
    stem:   ['有个柄', 'a stalk'],
    peel:   ['要剥皮', 'you peel it'],
    shell:  ['有硬壳', 'a hard shell'],
    bark:   ['汪汪叫', 'it says woof'],
    meow:   ['喵喵叫', 'it says meow'],
    tweet:  ['啾啾叫', 'it says tweet'],
    jump:   ['会跳', 'it hops'],
    brim:   ['有帽檐', 'it has a brim'],
    sail:   ['有帆', 'it has a sail'],
    quack:  ['嘎嘎叫', 'it quacks'],
    buzz:   ['嗡嗡叫', 'it buzzes'],
    stripe: ['有条纹', 'it has stripes'],
    bunch:  ['一串一串的', 'in a bunch'],
    cold:   ['冰冰的', 'it is cold'],
    fly:    ['能飞上天', 'it can fly'],
    ladder: ['有梯子', 'it has a ladder'],
    helmet: ['有头盔', 'it has a helmet'],
    sharp:  ['尖尖的', 'it is pointy'],
    write:  ['能写字', 'you write with it'],
    eyes:   ['戴在眼睛上', 'you wear it over your eyes'],
    back:   ['有靠背', 'it has a back'],
    basket: ['有篮子', 'it has a basket'],
    fast:   ['跑得快', 'it goes fast'],
    rain:   ['下雨天用', 'for rainy days'],
    handle: ['有把手', 'a handle'],
    roll:   ['会滚', 'it rolls'],
    candle: ['上面有蜡烛', 'a candle on top'],
    pair:   ['是一双', 'a pair'],
    foot:   ['穿在脚上', 'you wear them on your feet'],
    head:   ['戴在头上', 'you wear it on your head'],
    sun:    ['遮太阳', 'for sunny days'],
    brush:  ['有刷毛', 'bristles'],
    drop:   ['能装水', 'it holds water'],
    bounce: ['会弹起来', 'it bounces']
  };

  // ---------- 题库：24 个真实世界的常见东西 ----------
  // 每条特征来自不同维度（形状 / 颜色 / 部位 / 用途），3 条合在一起指向唯一一个物品
  const ITEMS = [
    // 规则：同一类里任意两个物品最多共用 1 条特征，而且每个物品至少有两个
    // 一条都不共用的同类伙伴 —— 出题时只用这两个当干扰项，孩子就不会看到"每张都对一点"
    { id: 'dog',      cat: 'animal', grp: 'pet', zh: '小狗',    en: 'Dog',      feats: ['fur', 'legs', 'bark'],
      props: ['fur', 'legs', 'bark', 'tail'] },
    { id: 'cat',      cat: 'animal', grp: 'pet', zh: '小猫',    en: 'Cat',      feats: ['ear-pointy', 'fur', 'meow'],
      props: ['fur', 'legs', 'meow', 'tail', 'ear-pointy'] },
    { id: 'elephant', cat: 'animal', grp: 'wild', zh: '大象',    en: 'Elephant', feats: ['trunk', 'legs', 'ear-big'],
      props: ['trunk', 'legs', 'ear-big'] },
    { id: 'fish',     cat: 'animal', grp: 'wild', zh: '小鱼',    en: 'Fish',     feats: ['water', 'fin', 'tail'],
      props: ['water', 'fin', 'tail'] },
    { id: 'bird',     cat: 'animal', grp: 'wild', zh: '小鸟',    en: 'Bird',     feats: ['wing', 'tweet', 'tail'],
      props: ['wing', 'tweet', 'tail', 'legs'] },
    { id: 'rabbit',   cat: 'animal', grp: 'pet', zh: '兔子',    en: 'Rabbit',   feats: ['ear-long', 'fur', 'jump'],
      props: ['ear-long', 'fur', 'jump', 'legs', 'tail'] },
    { id: 'duck',   cat: 'animal', grp: 'wild', zh: '鸭子', en: 'Duck',   feats: ['quack', 'water', 'yellow'],
      props: ['water', 'wing', 'quack', 'legs', 'yellow'] },
    { id: 'turtle', cat: 'animal', grp: 'wild', zh: '乌龟', en: 'Turtle', feats: ['shell', 'legs', 'green'],
      props: ['shell', 'legs', 'green', 'water', 'tail'] },
    { id: 'bee',    cat: 'animal', grp: 'wild', zh: '蜜蜂', en: 'Bee',    feats: ['buzz', 'wing', 'stripe'],
      props: ['wing', 'buzz', 'stripe', 'yellow', 'legs'] },

    { id: 'apple',      cat: 'food', grp: 'plant', zh: '苹果',   en: 'Apple',      feats: ['round', 'red', 'stem'],
      props: ['round', 'red', 'stem', 'sweet'] },
    { id: 'banana',     cat: 'food', grp: 'plant', zh: '香蕉',   en: 'Banana',     feats: ['long', 'yellow', 'peel'],
      props: ['long', 'yellow', 'peel', 'sweet'] },
    { id: 'watermelon', cat: 'food', grp: 'plant', zh: '西瓜',   en: 'Watermelon', feats: ['green', 'seed', 'round'],
      props: ['green', 'seed', 'round', 'sweet'] },
    { id: 'carrot',     cat: 'food', grp: 'plant', zh: '胡萝卜', en: 'Carrot',     feats: ['long', 'orange', 'leaf'],
      props: ['long', 'orange', 'leaf'] },
    { id: 'egg',        cat: 'food', grp: 'made', zh: '鸡蛋',   en: 'Egg',        feats: ['white', 'shell', 'oval'],
      props: ['white', 'shell', 'oval', 'round'] },
    { id: 'cake',       cat: 'food', grp: 'made', zh: '蛋糕',   en: 'Cake',       feats: ['candle', 'sweet', 'white'],
      props: ['candle', 'sweet', 'white', 'round'] },
    { id: 'strawberry', cat: 'food', grp: 'plant', zh: '草莓',   en: 'Strawberry', feats: ['red', 'seed', 'leaf'],
      props: ['red', 'seed', 'leaf', 'sweet', 'round'] },
    { id: 'grapes',     cat: 'food', grp: 'plant', zh: '葡萄',   en: 'Grapes',     feats: ['bunch', 'round', 'sweet'],
      props: ['bunch', 'round', 'sweet', 'seed'] },
    { id: 'icecream',   cat: 'food', grp: 'made',  zh: '冰淇淋', en: 'Ice cream',  feats: ['cold', 'round', 'white'],
      props: ['cold', 'sweet', 'white', 'round'] },

    { id: 'car',  cat: 'vehicle', grp: 'land', zh: '小汽车', en: 'Car',   feats: ['wheel', 'window', 'fast'],
      props: ['wheel', 'window', 'fast', 'red'] },
    { id: 'bus',  cat: 'vehicle', grp: 'land', zh: '公交车', en: 'Bus',   feats: ['wheel', 'long', 'yellow'],
      props: ['wheel', 'window', 'long', 'yellow'] },
    { id: 'plane', grp: 'air', cat: 'vehicle', zh: '飞机',   en: 'Plane', feats: ['wing', 'window', 'white'],
      props: ['wing', 'window', 'white', 'fast'] },
    { id: 'train', grp: 'land', cat: 'vehicle', zh: '火车',   en: 'Train', feats: ['long', 'window', 'smoke'],
      props: ['long', 'window', 'smoke', 'wheel'] },
    { id: 'bike', cat: 'vehicle', grp: 'bike', zh: '自行车', en: 'Bike',  feats: ['handle', 'pair', 'foot'],
      props: ['handle', 'pair', 'foot', 'wheel'],
      alt: { pair: ['两个轮子', 'two wheels'], foot: ['用脚蹬', 'you pedal it'] } },
    { id: 'ship', cat: 'vehicle', grp: 'water', zh: '轮船',   en: 'Ship',  feats: ['water', 'white', 'sail'],
      props: ['water', 'white', 'sail', 'long'] },
    { id: 'balloon',    cat: 'vehicle', grp: 'air',   zh: '热气球',   en: 'Balloon',    feats: ['fly', 'round', 'basket'],
      props: ['fly', 'round', 'basket'] },
    { id: 'firetruck',  cat: 'vehicle', grp: 'land',  zh: '消防车',   en: 'Fire truck', feats: ['red', 'wheel', 'ladder'],
      props: ['red', 'wheel', 'ladder', 'window', 'fast'] },
    { id: 'motorcycle', cat: 'vehicle', grp: 'bike',  zh: '摩托车',   en: 'Motorcycle', feats: ['wheel', 'helmet', 'handle'],
      props: ['wheel', 'helmet', 'fast', 'handle'] },

    { id: 'umbrella',  cat: 'thing', grp: 'wear', zh: '雨伞',   en: 'Umbrella',   feats: ['rain', 'stem', 'round'],
      props: ['rain', 'stem', 'handle', 'round'] },
    { id: 'toothbrush', grp: 'small', cat: 'thing', zh: '牙刷',   en: 'Toothbrush', feats: ['long', 'brush', 'handle'],
      props: ['long', 'brush', 'handle'] },
    { id: 'cup',       cat: 'thing', grp: 'small', zh: '杯子',   en: 'Cup',        feats: ['drop', 'handle', 'white'],
      props: ['drop', 'handle', 'white', 'round'] },
    { id: 'shoe',      cat: 'thing', grp: 'shoe', zh: '鞋子',   en: 'Shoe',       feats: ['pair', 'foot', 'long'],
      props: ['pair', 'foot', 'long', 'red'] },
    { id: 'ball',      cat: 'thing', grp: 'toy', zh: '皮球',   en: 'Ball',       feats: ['round', 'roll', 'bounce'],
      props: ['round', 'roll', 'bounce'] },
    { id: 'hat',       cat: 'thing', grp: 'wear', zh: '帽子',   en: 'Hat',        feats: ['head', 'brim', 'sun'],
      props: ['head', 'brim', 'sun', 'round'] },
    { id: 'chair',   cat: 'thing', grp: 'furniture', zh: '椅子', en: 'Chair',   feats: ['legs', 'back', 'handle'],
      props: ['legs', 'back', 'handle'] },
    { id: 'pencil',  cat: 'thing', grp: 'small',     zh: '铅笔', en: 'Pencil',  feats: ['long', 'sharp', 'write'],
      props: ['long', 'sharp', 'write', 'yellow'] },
    { id: 'glasses', cat: 'thing', grp: 'wear',      zh: '眼镜', en: 'Glasses', feats: ['eyes', 'pair', 'round'],
      props: ['eyes', 'pair', 'round', 'handle'] },
  ];

  const CATS = {
    animal:  ['动物', 'animals'],
    food:    ['吃的', 'food'],
    vehicle: ['车和船', 'vehicles'],
    thing:   ['日用品', 'everyday things']
  };

  return { ICONS, ART, FEATS, ITEMS, CATS };
})();

// ===================== 游戏 =====================
window.LEGO_CARDS = (function () {
  const D = window.LEGO_CARDS_DATA;
  const I18N = window.LEGO_I18N;
  const isEn = () => I18N.lang === 'en';
  const L = (zh, en) => isEn() ? en : zh;
  const FX = () => window.LEGO_FX || {};
  const ROUND = 5;          // 一轮 5 题
  const OPTS = 3;           // 每题 3 个选项

  const byId = {};
  D.ITEMS.forEach(it => { byId[it.id] = it; });
  const name = (it) => isEn() ? it.en : it.zh;
  // 每条线索在全题库里有几个物品具备 —— 越少越能定住答案，排在前面
  const RARITY = {};
  D.ITEMS.forEach(it => (it.props || []).forEach(p => { RARITY[p] = (RARITY[p] || 0) + 1; }));
  const clueOrder = (it) => it.feats.slice().sort((a, b) => (RARITY[a] || 0) - (RARITY[b] || 0));
  const featWord = (k, it) => {
    const w = (it && it.alt && it.alt[k]) || D.FEATS[k] || [k, k];
    return w[isEn() ? 1 : 0];
  };
  const featLine = (it) => clueOrder(it).map(f => featWord(f, it)).join(isEn() ? ', ' : '，');

  let root = null;
  let st = null;            // { deck, qi, wrong, locked, q, done }
  let savedTabs = [];

  const $ = (id) => document.getElementById(id);
  const say = (s) => { try { FX().say(s); } catch (e) { /* 没声音也能玩 */ } };

  function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }

  // 干扰项：按"真实属性表"逐个排除 —— 干扰项身上不能有任何一条线索对应的属性。
  // 优先同类（看起来相关），同类不够时从别的类补，绝不凑一个"也有点像"的进来。
  function pickOptions(target) {
    const clean = D.ITEMS.filter(x => x.id !== target.id &&
      !x.props.some(p => target.feats.indexOf(p) >= 0));
    const same = shuffle(clean.filter(x => x.cat === target.cat))
      .sort((a, b) => (a.grp === target.grp ? 1 : 0) - (b.grp === target.grp ? 1 : 0));   // 长得像的同组排后面
    const other = shuffle(clean.filter(x => x.cat !== target.cat));
    const pool = same.slice(0, OPTS - 1);
    while (pool.length < OPTS - 1 && other.length) pool.push(other.shift());
    return shuffle([target].concat(pool));
  }

  // ---------- 界面骨架 ----------
  // 吉祥物：一只圆头圆脑的小猫头鹰，答对会跳，答错会歪头
  const MASCOT =
    '<svg viewBox="0 0 100 100">' +
      '<path d="M22 30l-4-14 16 8M78 30l4-14-16 8" fill="#e0a11c"/>' +
      '<ellipse cx="50" cy="56" rx="30" ry="32" fill="#f5cd2f"/>' +
      '<ellipse cx="50" cy="64" rx="20" ry="22" fill="#fff3d6"/>' +
      '<circle cx="38" cy="44" r="12" fill="#fff"/><circle cx="62" cy="44" r="12" fill="#fff"/>' +
      '<circle cx="38" cy="44" r="6" fill="#2b2b2b"/><circle cx="62" cy="44" r="6" fill="#2b2b2b"/>' +
      '<circle cx="40" cy="42" r="2.2" fill="#fff"/><circle cx="64" cy="42" r="2.2" fill="#fff"/>' +
      '<path d="M46 56h8l-4 7Z" fill="#f08a1e"/>' +
      '<path d="M18 54c-6 4-8 10-6 14" stroke="#e0a11c" stroke-width="5" fill="none"/>' +
      '<path d="M82 54c6 4 8 10 6 14" stroke="#e0a11c" stroke-width="5" fill="none"/>' +
      '<path d="M42 84l-2 6M58 84l2 6" stroke="#f08a1e" stroke-width="5"/>' +
    '</svg>';
  const PRAISE = [
    ['真棒！', 'Great job!'], ['太厉害了！', 'Amazing!'], ['答对啦！', 'You got it!'],
    ['你真聪明！', 'So clever!'], ['好厉害！', 'Wow!'], ['就是它！', 'That is it!']
  ];
  const STICKERS = ['⭐', '🌟', '🎈', '🦋', '🌈', '🚀', '🐣', '🍦', '🎁', '🐬'];
  const STICKER_KEY = 'lego-cards-stickers';
  const stickerCount = () => { try { return parseInt(localStorage.getItem(STICKER_KEY) || '0', 10) || 0; } catch (e) { return 0; } };

  function build() {
    root = document.createElement('div');
    root.id = 'cardsRoot';
    root.className = 'hidden';
    const clouds = [
      '<div class="cloud" style="width:120px;height:52px;top:8%;left:0;animation:drift 46s linear infinite"></div>',
      '<div class="cloud" style="width:90px;height:40px;top:26%;left:0;animation:drift 62s linear infinite -20s"></div>',
      '<div class="cloud" style="width:150px;height:62px;top:70%;left:0;animation:drift 74s linear infinite -40s"></div>'
    ].join('');
    root.innerHTML =
      '<div class="cardsSky">' + clouds + '</div>' +
      '<div class="cardsTop">' +
        '<div class="cardsMascot" id="cardsMascot">' + MASCOT + '</div>' +
        '<div class="cardsStars" id="cardsStars"></div>' +
        '<button class="cardsExit" id="cardsExit"></button>' +
      '</div>' +
      '<div class="cardsBody" id="cardsBody"></div>';
    document.body.appendChild(root);
    // 戳一下吉祥物：它会跳一下并喊加油（孩子最爱点这个）
    $('cardsMascot').onclick = () => {
      mascot('happy');
      try { FX().tone(1050, 0.1, 0, 'triangle'); } catch (e) { }
      say(L('加油！', 'You can do it!'));
    };
    // 孩子会乱点：关掉要连点两下才生效
    let exitArmed = 0;
    $('cardsExit').onclick = () => {
      const now = Date.now();
      if (now - exitArmed < 3000) { close(); return; }
      exitArmed = now;
      $('cardsExit').textContent = L('再点一下', 'Tap again');
      setTimeout(() => { if (root && !root.classList.contains('hidden') && st) renderDots(); }, 3000);
    };
  }

  function open() {
    if (!root) build();
    savedTabs = [...document.querySelectorAll('.tab.active')].map(t => t.id);
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    const tab = $('tab-cards');
    if (tab) tab.classList.add('active');
    document.body.classList.add('cards');
    root.classList.remove('hidden');
    startRound();
  }

  function close() {
    if (root) root.classList.add('hidden');
    document.body.classList.remove('cards');
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    const restore = savedTabs.length ? savedTabs : ['tab-free'];
    for (const id of restore) { const el = $(id); if (el) el.classList.add('active'); }
    st = null;
  }

  function startRound() {
    const deck = shuffle(D.ITEMS).slice(0, ROUND).map(x => x.id);
    st = { deck, qi: 0, wrong: 0, locked: false, q: null, done: false };
    askNext();
  }

  function askNext() {
    if (st.qi >= ROUND) { return finish(); }
    const target = byId[st.deck[st.qi]];
    st.wrong = 0; st.locked = false;
    st.q = { target, options: pickOptions(target) };
    render();
    // 进题就把 3 条特征念一遍：3 岁不识字，念出来才是题目
    setTimeout(() => say(featLine(target) + (isEn() ? '. What is it?' : '，这是什么？')), 260);
  }

  function renderDots() {
    const el = $('cardsStars');
    if (!el) return;
    el.innerHTML = '';
    for (let i = 0; i < ROUND; i++) {
      const sp = document.createElement('span');
      sp.textContent = '★';
      if (i < st.qi) sp.className = 'on';
      el.appendChild(sp);
    }
    $('cardsExit').textContent = L('关掉', 'Close');
  }

  // 吉祥物表情
  function mascot(mood) {
    const m = $('cardsMascot');
    if (!m) return;
    m.classList.remove('happy', 'oops');
    void m.offsetWidth;                       // 重新触发动画
    if (mood) m.classList.add(mood);
  }

  // 答对时从卡片里蹦出来的小星星
  function sparkle(el, emoji) {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const sp = document.createElement('div');
      sp.className = 'spark';
      sp.textContent = emoji || '⭐';
      sp.style.left = (r.left + r.width / 2 - 10) + 'px';
      sp.style.top = (r.top + r.height / 2 - 10) + 'px';
      sp.style.setProperty('--dx', (Math.random() * 180 - 90).toFixed(0) + 'px');
      sp.style.setProperty('--dy', (-60 - Math.random() * 90).toFixed(0) + 'px');
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 750);
    }
  }

  function render() {
    renderDots();
    const q = st.q, t = q.target;
    const body = $('cardsBody');
    body.innerHTML =
      '<div class="cardsAsk">' + L('这是什么？', 'What is it?') + '</div>' +
      '<div class="cardsFeats" id="cardsFeats">' +
        clueOrder(t).map(k =>
          '<div class="featCard" data-f="' + k + '">' +
            '<div class="featArt">' + D.ICONS[k] + '</div>' +
            '<div class="featWord">' + featWord(k, t) + '</div>' +
          '</div>').join('') +
      '</div>' +
      '<div class="cardsOpts" id="cardsOpts">' +
        q.options.map(it =>
          '<div class="optCard" data-id="' + it.id + '">' +
            '<div class="optArt">' + D.ART[it.id] + '</div>' +
            '<div class="optName">&nbsp;</div>' +
          '</div>').join('') +
      '</div>' +
      '<div class="cardsFoot" id="cardsFoot"></div>' +
      '<div class="cardsBtns"><button class="cardsReplay gray" id="cardsReplay">🔊 ' +
        L('再听一遍', 'Say it again') + '</button></div>';

    document.querySelectorAll('#cardsFeats .featCard').forEach(el => {
      el.onclick = () => say(featWord(el.dataset.f, t));
    });
    document.querySelectorAll('#cardsOpts .optCard').forEach(el => {
      el.onclick = () => answer(el.dataset.id);
    });
    $('cardsReplay').onclick = () => {
      say(featLine(t) + (isEn() ? '. What is it?' : '，这是什么？'));
    };
  }

  function answer(id) {
    if (!st || st.locked) return;
    const t = st.q.target;
    const card = document.querySelector('#cardsOpts .optCard[data-id="' + id + '"]');
    if (id === t.id) {
      st.locked = true;
      card.classList.add('ok', 'pop');
      document.querySelector('#cardsOpts .optCard[data-id="' + t.id + '"] .optName').textContent = name(t);
      try { FX().ding(); } catch (e) { }
      mascot('happy');
      sparkle(card, ['⭐', '✨', '💫'][Math.floor(Math.random() * 3)]);
      const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
      $('cardsFoot').textContent = praise[isEn() ? 1 : 0];
      say(L('Bingo！', 'Bingo! ') + praise[isEn() ? 1 : 0] + name(t));
      setTimeout(next, 1250);
      return;
    }
    // 答错：噗一声，卡片抖一下；第二次错就直接教他
    st.wrong++;
    card.classList.add('no');
    try { FX().boop(); } catch (e) { }
    mascot('oops');
    if (st.wrong < 2) {
      $('cardsFoot').textContent = L('再试试看～', 'Try again ~');
      say(L('再试试看', 'Try again'));
      setTimeout(() => card.classList.remove('no'), 700);
      return;
    }
    st.locked = true;
    const right = document.querySelector('#cardsOpts .optCard[data-id="' + t.id + '"]');
    right.classList.add('hint');
    right.querySelector('.optName').textContent = name(t);
    $('cardsFoot').textContent = L('是这个哦', 'This one!');
    say(L('是这个哦，', 'This one, ') + name(t));
    setTimeout(next, 1700);
  }

  function next() {
    st.qi++;
    if (st.qi >= ROUND) return finish();
    askNext();
  }

  function finish() {
    st.done = true;
    renderDots();
    try { FX().fanfare(); FX().confetti(); } catch (e) { }
    mascot('happy');
    let got = stickerCount() + 1;
    try { localStorage.setItem(STICKER_KEY, String(got)); } catch (e) { }
    const sticker = STICKERS[(got - 1) % STICKERS.length];
    say(L('太棒了！你全玩完啦！得到一颗', 'Awesome! You finished! You earned a ') + sticker);
    $('cardsBody').innerHTML =
      '<div class="cardsDone">' +
        '<div class="cardsSticker"><div class="stickerBig">' + sticker + '</div>' +
        '<div class="stickerCount">' + L('第 ', 'Sticker #') + got + L(' 张贴纸！', '!') + '</div></div>' +
        '<div class="cardsDoneTitle">' + L('太棒了！', 'Awesome!') + '</div>' +
        '<div class="cardsBtns">' +
          '<button id="cardsAgain">' + L('再来一轮', 'Play again') + '</button>' +
          '<button id="cardsQuit" class="gray">' + L('不玩了', 'Stop') + '</button>' +
        '</div>' +
      '</div>';
    $('cardsAgain').onclick = startRound;
    $('cardsQuit').onclick = close;
  }

  // 中 / EN 切换时由 main.js 调用
  function relanguage() {
    if (!root || root.classList.contains('hidden') || !st) return;
    if (st.done) finish(); else render();
  }

  return { open, close, relanguage };
})();

// ---------- 预览页用：把图标和物品图都摊开看（tools/cards-preview.html 里用） ----------
window.LEGO_CARDS_SHEET = function (which) {
  const D = window.LEGO_CARDS_DATA;
  return (which === 'icons' ? Object.keys(D.ICONS) : Object.keys(D.ART)).map(k =>
    '<figure><div class="art">' + (which === 'icons' ? D.ICONS : D.ART)[k] + '</div><figcaption>' +
    k + (which === 'icons' && D.FEATS[k] ? ' · ' + D.FEATS[k][0] : '') + '</figcaption></figure>').join('');
};
