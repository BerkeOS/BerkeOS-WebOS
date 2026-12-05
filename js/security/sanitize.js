
        const Security = {
            escapeHtml: function(str) {
                if (str === null || str === undefined) return '';
                return String(str)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            },

            jsArg: function(str) {
                if (str === null || str === undefined) return '';
                const js = String(str)
                    .replace(/\\/g, '\\\\')
                    .replace(/'/g, "\\'")
                    .replace(/\r/g, '\\r')
                    .replace(/\n/g, '\\n')
                    .replace(/\u2028/g, '\\u2028')
                    .replace(/\u2029/g, '\\u2029');
                return this.escapeHtml(js);
            },

            sanitizeHtml: function(html) {
                if (html === null || html === undefined) return '';
                if (typeof window !== 'undefined' && window.DOMPurify) {
                    return window.DOMPurify.sanitize(String(html), {
                        ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'br', 'div', 'span', 'code', 'pre', 'ul', 'ol', 'li', 'a'],
                        ALLOWED_ATTR: ['class', 'href', 'target', 'rel'],
                        ALLOW_DATA_ATTR: false
                    });
                }
                console.warn('DOMPurify yüklenemedi, içerik escape edilerek gösteriliyor.');
                return this.escapeHtml(html);
            },

            escapeAndNewlineToBr: function(str) {
                return this.escapeHtml(str).replace(/\n/g, '<br>');
            },

            sanitizeName: function(name) {
                if (name === null || name === undefined) return '';
                const DANGEROUS_NAMES = ['__proto__', 'constructor', 'prototype'];
                if (DANGEROUS_NAMES.includes(String(name))) return '_' + name;
                let clean = String(name)
                    .replace(/[<>"'`]/g, '')
                    .replace(/[\/\\]/g, '')
                    .replace(/[\x00-\x1F\x7F]/g, '')
                    .trim();
                if (clean === '.' || clean === '..') clean = '_' + clean;
                return clean.slice(0, 255);
            },

            isSafeHttpsUrl: function(url) {
                try {
                    return new URL(url).protocol === 'https:';
                } catch (e) {
                    return false;
                }
            },

            isSafeWallpaperSource: function(url) {
                if (this.isSafeHttpsUrl(url)) return true;
                if (/^assets\/wallpapers\/[A-Za-z0-9_-]+\.(webp|jpe?g|png)$/.test(String(url || ''))) return true;
                return /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(String(url || ''));
            },

            constantTimeEqual: function(a, b) {
                if (typeof a !== 'string' || typeof b !== 'string') return false;
                const maxLen = Math.max(a.length, b.length);
                let result = 0;
                for (let i = 0; i < maxLen; i++) {
                    const ca = i < a.length ? a.charCodeAt(i) : 0;
                    const cb = i < b.length ? b.charCodeAt(i) : 0;
                    result |= ca ^ cb;
                }
                result |= (a.length ^ b.length);
                return result === 0;
            }
        };
