import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';

@customElement('cr-desktop')
export class CrDesktop extends LitElement {
  static styles = css`
    :host {
      position: fixed; inset: 0;
      display: grid; grid-template-rows: 1fr auto;
      background: var(--cr-surface); color: var(--cr-on-surface);
      font-family: var(--cr-font);
    }
    .area { position: relative; overflow: hidden; }
    .dock { position: relative; }
  `;

  render() {
    return html`
      <div class="area">
        <slot></slot>
      </div>
      <div class="dock">
        <slot name="dock"></slot>
      </div>
    `;
  }
}

declare global { interface HTMLElementTagNameMap { 'cr-desktop': CrDesktop } }
