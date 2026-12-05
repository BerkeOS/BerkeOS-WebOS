
const PdfReader = {
    _url: null, _name: '', _page: 1, _zoom: 100, _size: 0,

    _toBlob: function(content) {
        if (content instanceof Blob) return content;
        const s = String(content || '');
        let b64 = null;
        const m = s.match(/^data:([^,]*),(.*)$/s);
        if (m) {
            if (/;base64$/i.test(m[1])) b64 = m[2];
            else { try { return new Blob([decodeURIComponent(m[2])], { type: 'application/pdf' }); } catch (e) { return null; } }
        } else if (/^[A-Za-z0-9+/=\s]+$/.test(s.slice(0, 200)) && s.length > 100) b64 = s;
        if (b64 == null) return null;
        try {
            const bin = atob(b64.replace(/\s/g, ''));
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            return new Blob([arr], { type: 'application/pdf' });
        } catch (e) { return null; }
    },

    load: function(blob, name) {
        if (!blob) { LiteUI.notify('📕', tl('l.pdf_reader.could_not_read_the_pdf'), '📕', true); return; }
        if (blob.type !== 'application/pdf') blob = new Blob([blob], { type: 'application/pdf' });
        if (this._url) URL.revokeObjectURL(this._url);
        this._url = URL.createObjectURL(blob);
        this._name = name || 'document.pdf';
        this._size = blob.size;
        this._page = 1; this._zoom = 100;
        this._ui();
    },

    _src: function() {
        return this._url ? `${this._url}#page=${this._page}&zoom=${this._zoom}&view=FitH` : '';
    },

    _ui: function() { const b = LiteApps.body('pdfreader'); if (b) this.render(b); },

    render: function(body) {
        const E = LiteUI.esc;
        const has = !!this._url;
        body.innerHTML = `<div class="lite-app pdf-app">
            <div class="lite-toolbar pdf-bar">
                <button class="lite-btn primary" data-pdf="open">📂 ${tl('l.berke_dw.open')}</button>
                <button class="lite-btn" data-pdf="prev" ${has ? '' : 'disabled'}>◀</button>
                <input class="lite-input pdf-page" type="number" min="1" value="${this._page}" data-pdf="page" ${has ? '' : 'disabled'} title="${E(tl('l.pdf_reader.page'))}">
                <button class="lite-btn" data-pdf="next" ${has ? '' : 'disabled'}>▶</button>
                <button class="lite-btn" data-pdf="zout" ${has ? '' : 'disabled'}>−</button>
                <span class="s pdf-zoom">${this._zoom}%</span>
                <button class="lite-btn" data-pdf="zin" ${has ? '' : 'disabled'}>+</button>
                <button class="lite-btn" data-pdf="tab" ${has ? '' : 'disabled'}>↗ ${tl('l.pdf_reader.new_tab')}</button>
                <button class="lite-btn" data-pdf="dl" ${has ? '' : 'disabled'}>⬇ ${tl('l.berkeoyun.download')}</button>
                <span class="s pdf-name">${has ? E(this._name) + ' · ' + LiteUI.fmtSize(this._size) : ''}</span>
            </div>
            <div class="pdf-stage" id="pdf-stage">
                ${has ? `<iframe class="pdf-frame" src="${E(this._src())}" title="PDF"></iframe>`
                    : `<div class="pdf-empty"><div style="font-size:54px">📕</div>
                        <div>${tl('l.pdf_reader.drop_a_pdf_file_here_or_click_open')}</div>
                        <div class="s">${tl('l.pdf_reader.double_clicking_a_pdf_in_files_also')}</div>
                    </div>`}
            </div></div>`;
        const stage = body.querySelector('#pdf-stage');
        body.onclick = (e) => { const b = e.target.closest('[data-pdf]'); if (b && b.tagName === 'BUTTON') this._act(b.dataset.pdf); };
        const pg = body.querySelector('input[data-pdf="page"]');
        if (pg) pg.onchange = () => { this._page = Math.max(1, parseInt(pg.value, 10) || 1); this._reload(); };
        stage.ondragover = (e) => { e.preventDefault(); stage.classList.add('drag'); };
        stage.ondragleave = () => stage.classList.remove('drag');
        stage.ondrop = (e) => {
            e.preventDefault(); stage.classList.remove('drag');
            const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            if (f) this._fromFile(f);
        };
    },

    _reload: function() {
        const fr = document.querySelector('.pdf-frame');
        if (fr) fr.src = this._src();
        const z = document.querySelector('.pdf-zoom'); if (z) z.textContent = this._zoom + '%';
        const p = document.querySelector('input[data-pdf="page"]'); if (p) p.value = this._page;
    },

    _fromFile: function(f) {
        if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) {
            LiteUI.notify('📕', tl('l.pdf_reader.this_is_not_a_pdf_file'), '📕', true); return;
        }
        this.load(f, f.name);
    },

    _act: function(a) {
        switch (a) {
            case 'open': {
                const inp = document.createElement('input');
                inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
                inp.onchange = () => { if (inp.files[0]) this._fromFile(inp.files[0]); };
                inp.click(); return;
            }
            case 'prev': this._page = Math.max(1, this._page - 1); break;
            case 'next': this._page += 1; break;
            case 'zin': this._zoom = Math.min(400, this._zoom + 25); break;
            case 'zout': this._zoom = Math.max(25, this._zoom - 25); break;
            case 'tab': if (this._url) window.open(this._url, '_blank', 'noopener'); return;
            case 'dl': {
                if (!this._url) return;
                const a2 = document.createElement('a'); a2.href = this._url; a2.download = this._name; a2.click(); return;
            }
        }
        this._reload();
    },

    teardown: function() { if (this._url) { URL.revokeObjectURL(this._url); this._url = null; } }
};
window.PdfReader = PdfReader;
LiteApps.register('pdfreader', {
    setup: (win, body) => { PdfReader.render(body); },
    teardown: () => PdfReader.teardown()
});

function pdfOpenFile(filename, pathSegments, content) {
    openApp('pdfreader');
    let tries = 0;
    const go = () => {
        if (LiteApps.body('pdfreader')) { PdfReader.load(PdfReader._toBlob(content), filename); return; }
        if (++tries < 40) setTimeout(go, 50);
    };
    go();
}
window.pdfOpenFile = pdfOpenFile;
