import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';

@customElement('cr-dock')
export class CrDock extends LitElement {
  static styles = css`
    :host {
      display: flex; gap: .5rem; padding: .5rem .75rem;
      border-top: 1px solid var(--cr-border);
      background: var(--cr-win-header);
      backdrop-filter: blur(6px);
    }
    button {
      padding: .45rem .8rem; border-radius: 10px;
      border: 1px solid var(--cr-border); background: transparent;
      color: var(--cr-on-surface); cursor: pointer;
    }
    button.primary { background: var(--cr-primary); border-color: transparent; color: var(--cr-on-primary); }
  `;

  private addPoint() {
    this.dispatchEvent(new CustomEvent('cr-add-point', { bubbles: true, composed: true }));
  }

  render() {
    return html`
      <button class="primary" @click=${this.addPoint}>Add Point</button>
    `;
  }
}

declare global { interface HTMLElementTagNameMap { 'cr-dock': CrDock } }
