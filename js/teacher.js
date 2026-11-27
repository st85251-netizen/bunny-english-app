/* Teacher Lulu — an original bunny teacher drawn in SVG, animated by speech events. */
(function () {
  'use strict';

  const SVG = `
<svg viewBox="0 0 200 270" class="lulu" aria-label="Teacher Lulu">
  <g class="lulu-body">
    <g class="ears">
      <g class="ear ear-l"><ellipse cx="72" cy="52" rx="17" ry="48" fill="#fff" stroke="#e7d9ee" stroke-width="3"/><ellipse cx="72" cy="56" rx="8" ry="34" fill="#ffc2d6"/></g>
      <g class="ear ear-r"><ellipse cx="128" cy="52" rx="17" ry="48" fill="#fff" stroke="#e7d9ee" stroke-width="3"/><ellipse cx="128" cy="56" rx="8" ry="34" fill="#ffc2d6"/></g>
    </g>
    <path d="M58 250 Q60 180 100 176 Q140 180 142 250 Z" fill="#8ec5ff"/>
    <path d="M70 250 Q72 205 100 202 Q128 205 130 250 Z" fill="#b8dcff"/>
    <circle cx="100" cy="196" r="6" fill="#fff"/>
    <g class="arm arm-l"><path d="M64 192 Q40 210 46 232" stroke="#fff" stroke-width="14" stroke-linecap="round" fill="none"/></g>
    <g class="arm arm-r"><path d="M136 192 Q160 210 154 232" stroke="#fff" stroke-width="14" stroke-linecap="round" fill="none"/></g>
    <circle cx="100" cy="128" r="58" fill="#fff" stroke="#e7d9ee" stroke-width="3"/>
    <g class="bow"><path d="M124 80 l18 -10 v22 z M124 80 l-16 -10 v22 z" fill="#ff7aa8"/><circle cx="124" cy="81" r="5" fill="#ff4f8b"/></g>
    <g class="eyes">
      <g class="eye"><ellipse cx="78" cy="122" rx="8" ry="10" fill="#3a2a40"/><circle cx="81" cy="118" r="3" fill="#fff"/></g>
      <g class="eye"><ellipse cx="122" cy="122" rx="8" ry="10" fill="#3a2a40"/><circle cx="125" cy="118" r="3" fill="#fff"/></g>
    </g>
    <g class="happy-eyes"><path d="M70 124 q8 -10 16 0" stroke="#3a2a40" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M114 124 q8 -10 16 0" stroke="#3a2a40" stroke-width="4" fill="none" stroke-linecap="round"/></g>
    <ellipse cx="66" cy="142" rx="10" ry="6" fill="#ffc2d6" opacity=".8"/>
    <ellipse cx="134" cy="142" rx="10" ry="6" fill="#ffc2d6" opacity=".8"/>
    <path d="M95 134 q5 5 10 0" fill="#ff8fb1"/>
    <g class="mouth-wrap"><ellipse class="mouth" cx="100" cy="152" rx="9" ry="5" fill="#c2416b"/></g>
    <path class="smile" d="M88 148 q12 12 24 0" stroke="#3a2a40" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  </g>
</svg>`;

  const Teacher = {
    el: null,
    mount(container) {
      if (this.el && container.contains(this.el)) { this.setMood('idle'); return; }
      container.innerHTML = SVG;
      this.el = container.querySelector('.lulu');
      this.setMood('idle');
      Speech.on('start', (o) => { if (!o.friend) this.el.classList.add('talking'); });
      Speech.on('end', () => this.el && this.el.classList.remove('talking'));
    },
    setMood(m) {
      if (!this.el) return;
      this.el.classList.remove('happy', 'wave', 'jump', 'think', 'sleep');
      if (m && m !== 'idle') this.el.classList.add(m);
    },
    flash(m, ms) {
      this.setMood(m);
      clearTimeout(this._t);
      this._t = setTimeout(() => this.setMood('idle'), ms || 1400);
    },
  };

  window.Teacher = Teacher;
  window.LULU_SVG = SVG;
})();
