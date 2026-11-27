/* Shared by the app and tools/gen-audio.js: maps a spoken line to its recorded clip id. */
(function (root) {
  'use strict';
  function norm(text) { return String(text).replace(/\s+/g, ' ').trim(); }
  function fnv(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(36);
  }
  /** voice: 'en' teacher English · 'zh' teacher Chinese · 'fr' animal friend; slow: slower English repetition */
  function clipKey(text, voice, slow) {
    const t = norm(text);
    return `${voice}${slow ? 's' : 'n'}_${fnv(t)}${t.length.toString(36)}`;
  }
  function voiceOf(opts) {
    opts = opts || {};
    if (opts.lang === 'zh-TW') return { voice: 'zh', slow: false };
    return { voice: opts.friend ? 'fr' : 'en', slow: !!(opts.rate && opts.rate <= 0.8) };
  }
  const ClipKey = { clipKey, voiceOf, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = ClipKey;
  else root.ClipKey = ClipKey;
})(typeof window !== 'undefined' ? window : globalThis);
