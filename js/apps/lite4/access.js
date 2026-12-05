const AccessApp = {
    host: null,
    render: function (body) {
        this.host = body; const s = Lite4.a11y.get();
        const chk = (k, key) => `<label class="l4-card l4-row"><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}> ${tl(key)}</label>`;
        const F = [['none', tl('l.access.no_filter')], ['protanopia', 'Protanopia'], ['deuteranopia', 'Deuteranopia'], ['tritanopia', 'Tritanopia'], ['grayscale', tl('l.access.grayscale')], ['invert', tl('l.access.invert')]];
        body.innerHTML = `<div class="l4"><h3>♿ ${tl('l.access.accessibility_center')}</h3>
          ${chk('contrast', 'l.access.high_contrast')}
          ${chk('motion', 'l.access.reduce_motion')}
          ${chk('focus', 'l.access.strong_focus_ring')}
          ${chk('cursor', 'l.access.large_cursor')}
          ${chk('dyslexia', 'l.access.dyslexia_friendly_font')}
          ${chk('underline', 'l.access.underline_links')}
          ${chk('announce', 'l.access.speak_announcements')}
          <div class="l4-card l4-row"><span class="l4-grow">🎨 ${tl('l.access.color_blind_filter')}</span><select class="ac-f">${F.map(f => `<option value="${f[0]}" ${s.filter === f[0] ? 'selected' : ''}>${f[1]}</option>`).join('')}</select></div>
          <div class="l4-card l4-row"><span class="l4-grow">🔠 ${tl('l.access.text_size')}</span><input type="range" class="ac-s" min="90" max="160" step="10" value="${s.scale}"><span class="ac-sv">${s.scale}%</span></div>
          <div class="l4-row"><button class="ac-dic">🎤 ${tl('l.access.dictation_ctrl_alt_d')}</button><button class="ac-osk">⌨️ ${tl('l.access.on_screen_keyboard_ctrl_alt_k')}</button></div>
          <div class="l4-row"><button class="ac-say">🗣️ ${tl('l.access.read_selection')}</button><button class="ac-rst dng">${tl('l.berkestudio.reset')}</button></div></div>`;
        body.querySelectorAll('input[data-k]').forEach(i => i.onchange = () => Lite4.a11y.set(i.dataset.k, i.checked));
        body.querySelector('.ac-f').onchange = e => Lite4.a11y.set('filter', e.target.value);
        const r = body.querySelector('.ac-s'); r.oninput = () => { body.querySelector('.ac-sv').textContent = r.value + '%'; Lite4.a11y.set('scale', +r.value); };
        body.querySelector('.ac-dic').onclick = () => this.dictate();
        body.querySelector('.ac-osk').onclick = () => this.osk();
        body.querySelector('.ac-say').onclick = () => Lite4.a11y.speak(String(window.getSelection() || ''));
        body.querySelector('.ac-rst').onclick = () => { Lite4.set('a11y', {}); Lite4.a11y.apply(); this.render(body); };
    },
    teardown: function () { this.host = null; },

    lang: function () { try { return (typeof getCurrentLang === 'function' ? getCurrentLang() : 'en') || 'en'; } catch (e) { return 'en'; } },
    insert: function (txt) {
        const f = Lite4.lastField; if (!f || !f.isConnected) return false;
        f.focus();
        if (f.isContentEditable) { document.execCommand('insertText', false, txt); return true; }
        const s = f.selectionStart == null ? f.value.length : f.selectionStart, e = f.selectionEnd == null ? s : f.selectionEnd;
        f.setRangeText(txt, s, e, 'end'); f.dispatchEvent(new Event('input', { bubbles: true })); return true;
    },
    backspace: function () {
        const f = Lite4.lastField; if (!f || !f.isConnected) return;
        f.focus();
        if (f.isContentEditable) { document.execCommand('delete'); return; }
        const s = f.selectionStart, e = f.selectionEnd;
        if (s == null) return;
        if (s !== e) f.setRangeText('', s, e, 'end'); else if (s > 0) f.setRangeText('', s - 1, s, 'end');
        f.dispatchEvent(new Event('input', { bubbles: true }));
    },
    enter: function () {
        const f = Lite4.lastField; if (!f || !f.isConnected) return;
        f.focus();
        if (f.tagName === 'INPUT') { ['keydown', 'keypress', 'keyup'].forEach(t => f.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }))); }
        else this.insert('\n');
    },
    dictate: function () {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { LiteUI.notify('🎤', tl('l.access.this_browser_has_no_speech_recogniti'), '⚠️'); return false; }
        if (this._rec) { try { this._rec.stop(); } catch (e) {} return false; }
        if (!Lite4.p2p.allowed('browser')) { LiteUI.notify('🎤', 'Firewall', '🛡️'); return false; }
        const r = new SR();
        r.lang = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' }[this.lang()] || 'en-US';
        r.continuous = true; r.interimResults = false;
        r.onresult = ev => { for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) this.insert(ev.results[i][0].transcript.trim() + ' '); };
        r.onerror = ev => { LiteUI.notify('🎤', String(ev.error || 'error'), '⚠️'); };
        r.onend = () => { this._rec = null; this.micUi(); };
        try { r.start(); } catch (e) { return false; }
        this._rec = r; this.micUi();
        LiteUI.notify('🎤', tl('l.access.dictation_on_click_a_text_field_and'), '🎤');
        return true;
    },
    micUi: function () { const b = this.host && this.host.querySelector('.ac-dic'); if (b) b.classList.toggle('pri', !!this._rec); },
    LAYOUT: {
        en: ['1234567890-=', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm,.'],
        tr: ['1234567890*-', 'qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç.,'],
        de: ['1234567890ß', 'qwertzuiopü', 'asdfghjklöä', 'yxcvbnm,.-'],
        fr: ['1234567890°', 'azertyuiop', 'qsdfghjklm', 'wxcvbn,.é']
    },
    osk: function () {
        if (this._k) { this._k.remove(); this._k = null; return; }
        const lang = this.lang(), rows = this.LAYOUT[lang] || this.LAYOUT.en;
        let shift = false;
        const k = this._k = document.createElement('div'); k.className = 'l4-osk';
        k.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:2147483000;background:rgba(18,20,30,.96);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:8px;box-shadow:0 8px 30px rgba(0,0,0,.5);user-select:none;max-width:96vw';
        const up = c => shift ? c.toLocaleUpperCase(lang === 'tr' ? 'tr' : undefined) : c;
        const btn = (label, fn, w) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'min-width:' + (w || 38) + 'px;height:38px;margin:2px;border-radius:7px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.08);color:#fff;font:600 15px system-ui;cursor:pointer'; b.onmousedown = e => e.preventDefault(); b.onclick = fn; return b; };
        const draw = () => {
            k.innerHTML = '';
            rows.forEach(r => { const d = document.createElement('div'); d.style.textAlign = 'center'; [...r].forEach(c => d.appendChild(btn(up(c), () => this.insert(up(c))))); k.appendChild(d); });
            const d = document.createElement('div'); d.style.textAlign = 'center';
            const sb = btn('⇧', () => { shift = !shift; draw(); }, 52); if (shift) sb.style.background = '#0a84ff';
            d.appendChild(sb); d.appendChild(btn('⌫', () => this.backspace(), 52)); d.appendChild(btn('␣', () => this.insert(' '), 170));
            d.appendChild(btn('⏎', () => this.enter(), 52)); d.appendChild(btn('✕', () => { k.remove(); this._k = null; }, 42));
            k.appendChild(d);
        };
        draw(); document.body.appendChild(k);
    }
};
LiteApps.register('access', { setup: (win, body) => AccessApp.render(body), teardown: () => AccessApp.teardown() });
