/*
 * karate-max http-exchange embed renderer — registered with core's KarateReport.registerEmbed, so a feature
 * report shows each recorded exchange as request and response, an XML body indented and a JSON one
 * pretty-printed. Display only: the embed's bytes, and what a pair compares, are untouched. The recorded
 * JSON stays one click away under "recorded".
 */
(function () {
    'use strict';

    function b64utf8(b64) {
        var bin = atob(b64);
        try {
            var bytes = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) {
                bytes[i] = bin.charCodeAt(i);
            }
            return new TextDecoder('utf-8').decode(bytes);
        } catch (e) {
            return bin;
        }
    }

    function payload(embed) {
        var part = (embed.parts || []).find(function (p) {
            return (p.mime || '').indexOf('json') >= 0 && p.data;
        });
        if (!part) {
            return null;
        }
        try {
            return { text: b64utf8(part.data), data: JSON.parse(b64utf8(part.data)) };
        } catch (e) {
            return null;
        }
    }

    // a tag, a comment, a CDATA section, a declaration or a processing instruction; an attribute value may hold '>'
    var TOKEN = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<\/?[^\s\/>]+(?:\s+[^\s=\/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*\s*\/?>/g;

    /**
     * The document one element per line, indented by depth. Only whitespace between tags changes, and only
     * where the text parses as XML; an element holding text keeps it on its line, as written.
     */
    function prettyXml(text) {
        var s = String(text).trim();
        if (s.charAt(0) !== '<' || typeof DOMParser === 'undefined') {
            return null;
        }
        var doc = new DOMParser().parseFromString(s, 'application/xml');
        if (doc.getElementsByTagName('parsererror').length) {
            return null;
        }
        var tokens = [];
        var last = 0;
        var m;
        TOKEN.lastIndex = 0;
        while ((m = TOKEN.exec(s)) !== null) {
            if (m.index > last) {
                tokens.push({ kind: 'text', s: s.slice(last, m.index) });
            }
            var t = m[0];
            var kind = t.charAt(1) === '/' ? 'close' : t.charAt(1) === '!' || t.charAt(1) === '?' ? 'other'
                : /\/>$/.test(t) ? 'self' : 'open';
            tokens.push({ kind: kind, s: t });
            last = TOKEN.lastIndex;
        }
        if (last < s.length) {
            tokens.push({ kind: 'text', s: s.slice(last) });
        }
        // mixed content (text beside child elements) is left as written: indenting it would change what it says
        for (var k = 0; k < tokens.length; k++) {
            if (tokens[k].kind === 'text' && tokens[k].s.trim()
                && !(tokens[k - 1] && tokens[k - 1].kind === 'open' && tokens[k + 1] && tokens[k + 1].kind === 'close')) {
                return null;
            }
        }
        var lines = [];
        var depth = 0;
        var pad = function () { return new Array(depth + 1).join('  '); };
        for (var i = 0; i < tokens.length; i++) {
            var tok = tokens[i];
            if (tok.kind === 'text') {
                continue;
            }
            if (tok.kind === 'open') {
                var next = tokens[i + 1];
                if (next && next.kind === 'text' && next.s.trim() && tokens[i + 2] && tokens[i + 2].kind === 'close') {
                    lines.push(pad() + tok.s + next.s + tokens[i + 2].s);
                    i += 2;
                } else if (next && next.kind === 'close') {
                    lines.push(pad() + tok.s + next.s);
                    i += 1;
                } else {
                    lines.push(pad() + tok.s);
                    depth++;
                }
            } else if (tok.kind === 'close') {
                depth = Math.max(0, depth - 1);
                lines.push(pad() + tok.s);
            } else {
                lines.push(pad() + tok.s);
            }
        }
        return lines.join('\n');
    }

    function body(value) {
        if (value === null || value === undefined || value === '') {
            return null;
        }
        if (typeof value === 'object') {
            return JSON.stringify(value, null, 2);
        }
        var text = String(value);
        var xml = prettyXml(text);
        if (xml !== null) {
            return xml;
        }
        if (/^\s*[\[{]/.test(text)) {
            try {
                return JSON.stringify(JSON.parse(text), null, 2);
            } catch (e) {
                // not JSON after all: shown as recorded
            }
        }
        return text;
    }

    function headers(map, esc) {
        var out = '';
        Object.keys(map || {}).forEach(function (name) {
            var values = Array.isArray(map[name]) ? map[name] : [map[name]];
            values.forEach(function (v) {
                out += '<div><span class="text-cyan-700 dark:text-cyan-400">' + esc(name) + '</span>: ' + esc(String(v)) + '</div>';
            });
        });
        return out;
    }

    var PRE = 'm-0 mt-1 p-2 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 '
        + 'text-xs whitespace-pre-wrap break-all font-mono';

    function side(title, line, hdrs, value, note, esc) {
        var h = '<div class="mt-1"><div class="text-xs font-semibold text-slate-600 dark:text-slate-300">' + esc(title)
            + ' <span class="font-mono font-normal">' + esc(line) + '</span></div>';
        var hd = headers(hdrs, esc);
        if (hd) {
            h += '<div class="text-xs font-mono text-slate-600 dark:text-slate-400">' + hd + '</div>';
        }
        if (note) {
            h += '<div class="text-xs text-amber-700 dark:text-amber-400">' + esc(note) + '</div>';
        }
        var b = body(value);
        if (b !== null) {
            h += '<pre class="' + PRE + '">' + esc(b) + '</pre>';
        }
        return h + '</div>';
    }

    function render(embed, api) {
        var p = payload(embed);
        if (!p || !p.data || typeof p.data !== 'object') {
            return api._renderEmbedGeneric(embed);
        }
        var esc = api._esc.bind(api);
        var req = p.data.request || {};
        var res = p.data.response || {};
        var h = '<div class="my-1 text-sm">';
        h += side('request', (req.method || '') + ' ' + (req.url || req.path || ''), req.headers, req.body, null, esc);
        h += side('response', String(res.status == null ? '' : res.status)
                + (res.responseTime != null ? ' · ' + res.responseTime + ' ms' : ''), res.headers, res.body,
            res.withheld ? 'body withheld: ' + res.withheld : null, esc);
        h += '<details class="mt-1"><summary class="text-xs text-slate-500 cursor-pointer">recorded</summary>'
            + '<pre class="' + PRE + '">' + esc(p.text) + '</pre></details>';
        return h + '</div>';
    }

    window.KarateHttpExchange = { render: render, prettyXml: prettyXml };

    if (window.KarateReport && typeof window.KarateReport.registerEmbed === 'function') {
        window.KarateReport.registerEmbed('http-exchange', render);
    }
})();
