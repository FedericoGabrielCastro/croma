import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('cr-theme-switch')
export class CrThemeSwitch extends LitElement {
  static styles = css`
    :host { display: inline-block; }
    button {
      border:1px solid var(--cr-border); background: transparent; color: var(--cr-on-surface);
      padding:.35rem .6rem; border-radius: 10px; cursor: pointer;
    }
  `;
  @property({ reflect: true }) mode: 'dark'|'light' = 'dark';

  connectedCallback(): void {
    super.connectedCallback();
    const root = document.documentElement;
    this.mode = (root.getAttribute('data-theme') as any) || 'dark';
  }

  private toggle() {
    this.mode = this.mode === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', this.mode);
    this.dispatchEvent(new CustomEvent('cr-theme', { detail: { mode: this.mode }, bubbles: true, composed: true }));
  }

  render() { return html`<button @click=${this.toggle}>Theme: ${this.mode}</button>`; }
}
declare global { interface HTMLElementTagNameMap { 'cr-theme-switch': CrThemeSwitch } }
