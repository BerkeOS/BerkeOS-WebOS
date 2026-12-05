const FontRegistry = {
    KEY: 'installed_fonts_v1',
    list: [],
    _faces: {},
    _key() { return (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(this.KEY) : this.KEY; },
    async _load() {
        try { const v = await BerkeDB.get(this._key()); this.list = Array.isArray(v) ? v : []; } catch (e) { this.list = []; }
    },
    async _save() { try { await BerkeDB.set(this._key(), this.list); return true; } catch (e) { return false; } },
    async _register(f) {
        const face = new FontFace(f.family, 'url(' + f.dataUrl + ')');
        await face.load();
        document.fonts.add(face);
        this._faces[f.family] = face;
    },
    async init() {
        await this._load();
        for (const f of this.list.slice()) { try { await this._register(f); } catch (e) { console.warn('Font yüklenemedi:', f.family, e); } }
    },
    has(family) { return this.list.some(f => f.family === family); },
    async install(family, file, dataUrl) {
        family = String(family || '').replace(/["'\\;{}<>]/g, '').trim().slice(0, 80);
        if (!family) throw new Error('empty family');
        if (!/^data:[^,]*;base64,/.test(dataUrl)) throw new Error('bad data');
        if (this.has(family)) await this.remove(family);
        const f = { family, file: String(file || family), dataUrl, size: dataUrl.length, added: Date.now() };
        await this._register(f);
        this.list.push(f);
        if (!(await this._save())) { this.list.pop(); try { document.fonts.delete(this._faces[family]); } catch (e) {} throw new Error('save failed'); }
        return f;
    },
    async remove(family) {
        const i = this.list.findIndex(f => f.family === family);
        if (i < 0) return false;
        this.list.splice(i, 1);
        try { if (this._faces[family]) document.fonts.delete(this._faces[family]); } catch (e) {}
        delete this._faces[family];
        await this._save();
        return true;
    }
};
window.FontRegistry = FontRegistry;
document.addEventListener('DOMContentLoaded', () => { FontRegistry.init(); });
