/* <stat-band> — the stats band as a Lit element, the first roster band to migrate.
   docs/lit-migration.md describes moving the rest.

   Two rules shape this file. It renders into light DOM (createRenderRoot returns the host), so the
   band keeps its class-based CSS in sections.css — a shadow boundary would strand those styles.
   And it renders synchronously when render.js hands it data (performUpdate), because app.js's
   count-up walks .count[data-to] the moment renderStats() returns.

   The fallback does not live here: render.js checks window.customElements.get('stat-band') and
   writes the same rows as plain innerHTML when this element never defined — so a failed Lit import
   degrades to exactly the markup the band has always rendered. */
import { LitElement, html } from '../../vendor/lit/index.js';

/* render.js builds one plain row per stat ({ n, display, suffix, label, delay }) and feeds the
   same rows to both this template and its fallback string — the two paths cannot disagree. */
class StatBand extends LitElement {
  static properties = { stats: { attribute: false } };

  constructor() {
    super();
    this.stats = [];
  }

  createRenderRoot() {
    return this;
  }

  render() {
    return (this.stats || []).map((r) => html`<div class="stat reveal" style=${`--delay:${r.delay}s`}><span class="stat-value"><span class="count" data-to=${r.n}>${r.display}</span><span class="stat-suffix">${r.suffix}</span></span><span class="stat-label">${r.label}</span></div>`);
  }
}

customElements.define('stat-band', StatBand);
