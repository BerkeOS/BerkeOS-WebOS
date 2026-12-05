(function () {
    'use strict';
    const B = window.B3D = window.B3D || {};
    const WT = window.WowT;
    const isEn = (() => { try { return !!WT && WT('a', 'b') === 'b'; } catch (e) { return false; } })();
    const EN = { 'Dosya': 'File', 'Düzenle': 'Edit', 'Ekle': 'Add', 'Üret': 'Generate', 'Seç': 'Select', 'Nesne': 'Object', 'Görünüm': 'View', 'Render': 'Render', 'Yardım': 'Help', 'Yeni': 'New', 'Aç': 'Open', 'Kaydet': 'Save', 'Geri al': 'Undo', 'Yinele': 'Redo', 'Sil': 'Delete', 'Çoğalt': 'Duplicate', 'Kopyala': 'Copy', 'Yapıştır': 'Paste', 'Küp': 'Cube', 'Küre (UV)': 'UV Sphere', 'Silindir': 'Cylinder', 'Koni': 'Cone', 'Düzlem': 'Plane', 'Halka (Torus)': 'Torus', 'Nesne modu': 'Object Mode', 'Düzenle modu': 'Edit Mode', 'Heykel modu': 'Sculpt Mode', 'Işık': 'Light', 'Kamera': 'Camera', 'Malzeme': 'Material', 'Dünya': 'World', 'Sahne': 'Scene', 'Modelleme': 'Modeling', 'Heykel': 'Sculpt', 'Aydınlatma': 'Lighting', 'Animasyon': 'Animation', 'Düzen': 'Layout', 'Komut ara…': 'Search commands…', 'Tümünü seç': 'Select all', 'Hiçbiri': 'None', 'Ters çevir': 'Invert', 'Grupla': 'Group', 'Birleştir': 'Join', 'Aynala': 'Mirror', 'Hizala': 'Align', 'Gizle': 'Hide', 'Başlangıç': 'Default', 'Tema': 'Theme', 'Taşı': 'Move', 'Döndür': 'Rotate', 'Ölçekle': 'Scale', 'Ölç': 'Measure', 'Kalem': 'Draw', 'İmleç': 'Cursor', 'Dosyalar': 'Files', 'Projeler': 'Projects', 'Outliner': 'Outliner', 'Tel kafes': 'Wireframe', 'Katı': 'Solid', 'Malzeme önizleme': 'Material preview', 'Render önizleme': 'Rendered', 'Konum': 'Location', 'Dönme': 'Rotation', 'Ölçek': 'Scale', 'Görünür': 'Visible', 'Kaydedildi': 'Saved', 'Dışa aktar': 'Export', 'İçe aktar': 'Import', 'Yardım ve kısayollar': 'Help & shortcuts' };
    const tt = s => isEn && EN[s] ? EN[s] : s;
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

    B.THEMES = { aurora: 'Aurora', midnight: 'Gece Mavisi', neon: 'Neon', sakura: 'Sakura (açık)', paper: 'Kağıt (açık)' };
    const CSS = `
.b3{--bg:#090b15;--pn:rgba(22,25,42,.86);--pn2:rgba(32,36,58,.9);--tx:#e9ecff;--mu:#8f96bd;--ln:rgba(255,255,255,.09);--ac:#7c6cff;--ac2:#22d3ee;--ok:#5de0a5;--dg:#ff5d7a;--vp:#0f1220;--fs:12.5px;
position:relative;display:flex;flex-direction:column;width:100%;height:100%;background:radial-gradient(1200px 700px at 15% -10%,#1a1740 0,transparent 60%),radial-gradient(900px 600px at 100% 110%,#0b2a3a 0,transparent 55%),var(--bg);color:var(--tx);font:var(--fs)/1.35 Inter,'Segoe UI',system-ui,sans-serif;overflow:hidden;user-select:none;-webkit-user-select:none;outline:0}
.b3[data-th=midnight]{--bg:#060a14;--ac:#ffb454;--ac2:#ff6b6b;--vp:#0a0f1d;--pn:rgba(14,20,36,.88);--pn2:rgba(24,32,54,.92)}
.b3[data-th=neon]{--bg:#05030a;--ac:#00ffb3;--ac2:#ff2bd6;--vp:#080614;--pn:rgba(14,8,26,.88);--pn2:rgba(28,14,48,.92);--mu:#a58fd9}
.b3[data-th=sakura]{--bg:#f6eef3;--pn:rgba(255,255,255,.9);--pn2:rgba(250,238,246,.95);--tx:#2d2236;--mu:#7a6a86;--ln:rgba(60,30,80,.12);--ac:#e0559a;--ac2:#8a5cf6;--vp:#e9dfe8}
.b3[data-th=paper]{--bg:#efece4;--pn:rgba(255,253,247,.92);--pn2:rgba(244,240,229,.96);--tx:#26241e;--mu:#7b766a;--ln:rgba(40,36,20,.13);--ac:#2f7d6b;--ac2:#c8782a;--vp:#dcd8cc}
.b3 *{box-sizing:border-box}.b3 button,.b3 input,.b3 select{font:inherit;color:inherit}
.b3 button{cursor:pointer}.b3 ::-webkit-scrollbar{width:7px;height:7px}.b3 ::-webkit-scrollbar-thumb{background:rgba(140,150,200,.28);border-radius:9px}
.b3-top{display:flex;align-items:center;gap:6px;padding:6px 8px;height:44px;flex:none;border-bottom:1px solid var(--ln);background:linear-gradient(180deg,rgba(255,255,255,.04),transparent)}
.b3-logo{display:flex;align-items:center;gap:7px;font-weight:800;letter-spacing:.3px;padding-right:6px;white-space:nowrap}
.b3-logo i{width:24px;height:24px;border-radius:8px;background:conic-gradient(from 210deg,var(--ac),var(--ac2),var(--ac));display:grid;place-items:center;font-style:normal;color:#fff;font-size:14px;box-shadow:0 0 14px color-mix(in srgb,var(--ac) 55%,transparent)}
.b3-menus{display:flex;gap:1px}.b3-mn{background:none;border:0;padding:6px 9px;border-radius:8px;white-space:nowrap}.b3-mn:hover,.b3-mn.on{background:rgba(255,255,255,.09)}
.b3-ws{display:flex;gap:3px;margin-left:auto;overflow-x:auto;scrollbar-width:none;max-width:44%}.b3-ws::-webkit-scrollbar{display:none}
.b3-pill{border:1px solid transparent;background:none;padding:5px 11px;border-radius:99px;color:var(--mu);white-space:nowrap}.b3-pill:hover{color:var(--tx)}.b3-pill.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff;font-weight:700;box-shadow:0 2px 12px color-mix(in srgb,var(--ac) 40%,transparent)}
.b3-b{background:rgba(255,255,255,.06);border:1px solid var(--ln);border-radius:8px;padding:5px 9px;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;min-height:28px}.b3-b:hover{background:rgba(255,255,255,.13)}.b3-b.on{background:linear-gradient(135deg,var(--ac),var(--ac2));border-color:transparent;color:#fff;font-weight:600}.b3-b.dg{color:var(--dg)}.b3-b.sm{padding:2px 7px;min-height:22px;font-size:11.5px}.b3-b[disabled]{opacity:.4;pointer-events:none}.b3-b.ic{padding:4px 7px;min-width:30px;justify-content:center}
.b3-body{flex:1;display:flex;min-height:0;position:relative;padding:0 6px 4px;gap:6px}
.b3-vp{flex:1;position:relative;min-width:0;border-radius:14px;overflow:hidden;background:var(--vp);border:1px solid var(--ln);box-shadow:inset 0 0 60px rgba(0,0,0,.25)}
.b3-cvh{position:absolute;inset:0}
.b3-card{background:var(--pn);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid var(--ln);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.3)}
.b3-rail{position:absolute;left:8px;top:50px;display:flex;flex-direction:column;gap:3px;padding:5px;z-index:5;max-height:calc(100% - 110px);overflow-y:auto;scrollbar-width:none}.b3-rail::-webkit-scrollbar{display:none}
.b3-tl{width:38px;height:38px;border-radius:10px;border:1px solid transparent;background:none;display:grid;place-items:center;font-size:17px;position:relative}.b3-tl:hover{background:rgba(255,255,255,.1)}.b3-tl.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff;box-shadow:0 2px 12px color-mix(in srgb,var(--ac) 45%,transparent)}.b3-tl small{position:absolute;bottom:1px;right:3px;font-size:8px;opacity:.7}
.b3-sep{height:1px;background:var(--ln);margin:3px 4px}
.b3-hdr{position:absolute;left:58px;right:104px;top:8px;display:flex;gap:6px;flex-wrap:wrap;z-index:5;pointer-events:none}.b3-hdr>*{pointer-events:auto}
.b3-chip{display:flex;gap:2px;padding:3px;align-items:center}.b3-chip .b3-b{border-color:transparent;background:none;padding:3px 8px;min-height:26px}.b3-chip .b3-b:hover{background:rgba(255,255,255,.1)}.b3-chip .b3-b.on{background:linear-gradient(135deg,var(--ac),var(--ac2))}
.b3-nav{position:absolute;right:8px;top:104px;display:flex;flex-direction:column;gap:4px;padding:5px;z-index:5}.b3-nav button{width:38px;height:38px;border-radius:50%;border:1px solid var(--ln);background:rgba(255,255,255,.07);display:grid;place-items:center;font-size:16px;touch-action:none}.b3-nav button.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff}
.b3-axis{position:absolute;right:6px;top:6px;width:92px;height:92px;z-index:5;cursor:pointer}
.b3-info{position:absolute;left:58px;bottom:8px;font-size:11px;color:var(--mu);z-index:4;pointer-events:none;line-height:1.5;text-shadow:0 1px 3px #000}.b3-info b{color:var(--tx)}
.b3-modal{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);padding:7px 16px;border-radius:99px;z-index:7;font-weight:700;background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff;display:none}
.b3-box{position:absolute;border:1px dashed var(--ac2);background:color-mix(in srgb,var(--ac2) 14%,transparent);z-index:6;display:none;pointer-events:none}
.b3-ov2{position:absolute;inset:0;pointer-events:none;z-index:3}
.b3-vig{position:absolute;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.45))}
.b3-right{width:310px;flex:none;display:flex;flex-direction:column;gap:6px;min-height:0}
.b3-out{flex:0 0 36%;display:flex;flex-direction:column;min-height:120px;overflow:hidden}.b3-props{flex:1;display:flex;min-height:0;overflow:hidden}
.b3-ph{display:flex;align-items:center;gap:6px;padding:7px 9px;border-bottom:1px solid var(--ln);font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:.8px;color:var(--mu)}
.b3-ph input{flex:1;background:rgba(0,0,0,.2);border:1px solid var(--ln);border-radius:7px;padding:3px 7px;min-width:0;text-transform:none;letter-spacing:0;font-weight:400}
.b3-tree{flex:1;overflow:auto;padding:3px 4px}
.b3-o{display:flex;align-items:center;gap:4px;height:27px;padding-right:3px;border-radius:7px;cursor:pointer;white-space:nowrap}.b3-o:hover{background:rgba(255,255,255,.07)}.b3-o.sel{background:color-mix(in srgb,var(--ac) 30%,transparent)}.b3-o.act{background:color-mix(in srgb,var(--ac) 55%,transparent);font-weight:600}.b3-o.dim{opacity:.45}.b3-o.drop{outline:2px dashed var(--ac2)}
.b3-o .nm{flex:1;overflow:hidden;text-overflow:ellipsis;min-width:0}.b3-o .tg{width:18px;text-align:center;opacity:.8;font-size:12px}.b3-o .ex{width:14px;text-align:center;opacity:.6;font-size:9px}
.b3-o .ac{opacity:.5;width:22px;text-align:center;border-radius:5px}.b3-o .ac:hover{background:rgba(255,255,255,.15);opacity:1}
.b3-pt{width:44px;display:flex;flex-direction:column;border-right:1px solid var(--ln);overflow-y:auto;padding:4px;gap:2px;scrollbar-width:none}.b3-pt button{height:36px;border-radius:9px;border:0;background:none;font-size:16px;color:var(--mu);position:relative}.b3-pt button:hover{background:rgba(255,255,255,.08)}.b3-pt button.on{background:color-mix(in srgb,var(--ac) 35%,transparent);color:var(--tx)}
.b3-pb{flex:1;overflow:auto;padding:8px 10px 24px;min-width:0}
.b3-pb h4{margin:14px 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:.9px;color:var(--mu);display:flex;align-items:center;gap:6px}.b3-pb h4:first-child{margin-top:2px}.b3-pb h4:after{content:'';flex:1;height:1px;background:var(--ln)}
.b3-r{display:grid;grid-template-columns:88px 1fr;gap:6px;align-items:center;margin:4px 0;min-height:26px}.b3-r>label{color:var(--mu);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b3-r input[type=number],.b3-r input[type=text],.b3-r select,.b3-in{background:rgba(0,0,0,.22);border:1px solid var(--ln);border-radius:7px;padding:3px 6px;min-width:0;width:100%;height:26px}.b3-r input:focus,.b3-in:focus,.b3-r select:focus{outline:1px solid var(--ac);border-color:var(--ac)}
.b3-r select option{background:#1a1d30;color:#eee}
.b3-v3{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.b3-sl{display:flex;align-items:center;gap:6px}.b3-sl input[type=range]{flex:1;min-width:0;accent-color:var(--ac);height:18px}.b3-sl input[type=number]{width:62px!important;flex:none}
.b3-r input[type=color]{width:100%;height:26px;border:1px solid var(--ln);border-radius:7px;background:none;padding:1px}
.b3-chk{display:flex;align-items:center;gap:6px;margin:5px 0;cursor:pointer}.b3-chk input{accent-color:var(--ac);width:15px;height:15px}
.b3-seg{display:flex;border:1px solid var(--ln);border-radius:8px;overflow:hidden}.b3-seg button{flex:1;border:0;background:none;padding:4px 6px;font-size:11.5px}.b3-seg button.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff}
.b3-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:5px}.b3-gi{border:1px solid var(--ln);border-radius:9px;padding:6px 4px;text-align:center;background:rgba(255,255,255,.04);font-size:11px;display:flex;flex-direction:column;align-items:center;gap:3px;min-height:48px;justify-content:center}.b3-gi:hover{background:rgba(255,255,255,.12)}.b3-gi.on{outline:2px solid var(--ac)}.b3-gi i{font-style:normal;font-size:18px}
.b3-sw{width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.25);display:block}
.b3-mod{border:1px solid var(--ln);border-radius:11px;margin:6px 0;background:rgba(255,255,255,.03)}.b3-mod>.mh{display:flex;align-items:center;gap:5px;padding:5px 7px;font-weight:600}.b3-mod>.mh .nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.b3-mod>.mb{padding:2px 9px 7px;border-top:1px solid var(--ln)}
.b3-tm{flex:none;margin:0 6px 4px;display:flex;flex-direction:column;overflow:hidden}.b3-tmh{display:flex;gap:5px;align-items:center;padding:5px 8px;flex-wrap:wrap;border-bottom:1px solid var(--ln)}.b3-tmh input[type=number]{width:54px;background:rgba(0,0,0,.25);border:1px solid var(--ln);border-radius:7px;height:26px;padding:2px 5px}.b3-tmh select{background:rgba(0,0,0,.25);border:1px solid var(--ln);border-radius:7px;height:26px}
.b3-tmc{position:relative;height:100%;min-height:0;flex:1;display:flex}.b3-tmc canvas{display:block;width:100%;touch-action:none}
.b3-st{display:flex;gap:12px;align-items:center;padding:2px 12px 5px;font-size:11px;color:var(--mu);flex:none;white-space:nowrap;overflow:hidden}.b3-st b{color:var(--tx);font-weight:600}
.b3-pop{position:absolute;z-index:60;min-width:200px;max-width:92%;max-height:70%;overflow:auto;padding:5px;border-radius:12px;background:var(--pn2);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid var(--ln);box-shadow:0 14px 44px rgba(0,0,0,.5)}
.b3-mi{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}.b3-mi:hover{background:color-mix(in srgb,var(--ac) 35%,transparent)}.b3-mi .k{margin-left:auto;color:var(--mu);font-size:10.5px;padding-left:18px}.b3-mi .ic{width:18px;text-align:center}.b3-mi.off{opacity:.4;pointer-events:none}.b3-mi.chk:before{content:'✓';width:12px;color:var(--ac2)}
.b3-mh{padding:5px 10px 2px;font-size:10px;text-transform:uppercase;letter-spacing:.9px;color:var(--mu)}
.b3-dlg{position:absolute;inset:0;z-index:80;background:rgba(3,4,10,.55);backdrop-filter:blur(4px);display:grid;place-items:center;padding:10px}.b3-dlg>.b3-card{width:min(720px,100%);max-height:100%;display:flex;flex-direction:column;background:var(--pn2)}.b3-dlg .dh{padding:12px 16px;font-weight:800;font-size:14px;display:flex;align-items:center;border-bottom:1px solid var(--ln)}.b3-dlg .dh button{margin-left:auto}.b3-dlg .db{padding:12px 16px;overflow:auto;flex:1}.b3-dlg .df{padding:10px 16px;display:flex;gap:8px;justify-content:flex-end;border-top:1px solid var(--ln);flex-wrap:wrap}
.b3-pal{position:absolute;left:50%;top:60px;transform:translateX(-50%);width:min(520px,94%);z-index:90;padding:8px}.b3-pal input{width:100%;background:rgba(0,0,0,.28);border:1px solid var(--ac);border-radius:10px;padding:9px 12px;font-size:14px;outline:0}.b3-pal .l{max-height:340px;overflow:auto;margin-top:6px}
.b3-toast{position:absolute;left:50%;top:56px;transform:translateX(-50%);z-index:95;padding:8px 16px;border-radius:99px;background:var(--pn2);border:1px solid var(--ac);box-shadow:0 8px 30px rgba(0,0,0,.5);font-weight:600;max-width:92%;text-align:center}
.b3-proj{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.b3-pj{border:1px solid var(--ln);border-radius:12px;overflow:hidden;background:rgba(255,255,255,.04)}.b3-pj img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#000}.b3-pj .n{padding:6px 8px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.b3-pj .a{display:flex;gap:4px;padding:0 6px 6px}
.b3-kb{display:grid;grid-template-columns:auto 1fr;gap:4px 14px}.b3-kb kbd{background:rgba(255,255,255,.1);border:1px solid var(--ln);border-radius:5px;padding:1px 6px;font:11px ui-monospace,monospace;white-space:nowrap}
.b3-hint{color:var(--mu);font-size:11px;margin:4px 0;line-height:1.45}
.b3-dr{display:none}
.b3.cp .b3-menus{display:none}.b3.cp .b3-ws{max-width:56%}.b3.cp .b3-right{position:absolute;right:6px;top:0;bottom:0;width:min(92%,340px);z-index:30;transform:translateX(110%);transition:transform .22s}.b3.cp.ro .b3-right{transform:none}.b3.cp .b3-logo span{display:none}.b3.cp .b3-hdr{left:56px;right:54px}.b3.cp .b3-axis{width:72px;height:72px}.b3.cp .b3-nav{top:84px}.b3.cp .b3-tl{width:42px;height:42px}.b3.cp .b3-b{min-height:32px}.b3.cp .b3-mn-btn{display:inline-flex!important}
.b3-mn-btn{display:none}
.b3.cp .b3-r{grid-template-columns:78px 1fr}.b3.cp .b3-r input,.b3.cp .b3-r select{height:30px}
@media (max-width:520px){.b3-ws{display:none}}
`;
    B.injectCSS = function () { if (document.getElementById('b3-css')) return; const s = document.createElement('style'); s.id = 'b3-css'; s.textContent = CSS; document.head.appendChild(s); };
    B.UI = { esc, tt, $ };
})();
