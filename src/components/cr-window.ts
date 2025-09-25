import { LitElement, html, css, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';

type Edge = 'n'|'s'|'e'|'w'|'ne'|'nw'|'se'|'sw'|null;

@customElement('cr-window')
export class CrWindow extends LitElement {
  static z = 1;

  static styles = css`
    :host {
      position: absolute;
      box-shadow: var(--cr-elev-1);
      border: 1px solid var(--cr-border);
      border-radius: var(--cr-radius);
      background: var(--cr-surface);
      color: var(--cr-on-surface);
      user-select: none;
      contain: layout inline-size paint style;
    }
    .frame { display: grid; grid-template-rows: auto 1fr auto; height: 100%; }
    .header {
      display: flex; align-items: center; gap: .5rem;
      padding: .5rem .75rem; background: var(--cr-win-header);
      border-bottom: 1px solid var(--cr-border); cursor: move;
      border-top-left-radius: var(--cr-radius); border-top-right-radius: var(--cr-radius);
    }
    .title { font-weight: 600; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .content { padding: .75rem; overflow: auto; }
    .footer { padding: .5rem .75rem; border-top: 1px solid var(--cr-border); }
    .btn {
      background: transparent; border: 1px solid var(--cr-border);
      color: inherit; border-radius: 8px; padding: .25rem .5rem; cursor: pointer;
    }
    .btn.primary { background: var(--cr-primary); border-color: transparent; color: var(--cr-on-primary); }
    /* resize handles */
    .handle { position:absolute; }
    .n,.s { left:0; right:0; height:7px; cursor: ns-resize; }
    .e,.w { top:0; bottom:0; width:7px; cursor: ew-resize; }
    .n { top:-4px } .s { bottom:-4px }
    .e { right:-4px } .w { left:-4px }
    .ne,.nw,.se,.sw { width:10px; height:10px; }
    .ne { right:-5px; top:-5px; cursor: nesw-resize; }
    .nw { left:-5px; top:-5px; cursor: nwse-resize; }
    .se { right:-5px; bottom:-5px; cursor: nwse-resize; }
    .sw { left:-5px; bottom:-5px; cursor: nesw-resize; }
  `;

  @property({ reflect: true }) title = 'Window';
  @property({ type: Number }) x = 60;
  @property({ type: Number }) y = 60;
  @property({ type: Number }) w = 360;
  @property({ type: Number }) h = 220;
  @property({ type: Boolean }) minimizable = true;
  @property({ type: Boolean }) closable = true;

  @state() private dragging = false;
  @state() private resizing: Edge = null;

  connectedCallback(): void {
    super.connectedCallback();
    this.style.left = `${this.x}px`;
    this.style.top = `${this.y}px`;
    this.style.width = `${this.w}px`;
    this.style.height = `${this.h}px`;
    this.style.zIndex = String(++CrWindow.z);
  }

  private bringToFront() {
    this.style.zIndex = String(++CrWindow.z);
    this.dispatchEvent(new CustomEvent('cr-focus', { bubbles: true, composed: true }));
  }

  private onHeaderPointerDown(e: PointerEvent) {
    this.bringToFront();
    this.dragging = true;
    const startX = e.clientX, startY = e.clientY;
    const rect = this.getBoundingClientRect();
    const offX = startX - rect.left, offY = startY - rect.top;
    (e.target as Element).setPointerCapture(e.pointerId);

    const move = (ev: PointerEvent) => {
      this.x = Math.max(0, ev.clientX - offX);
      this.y = Math.max(0, ev.clientY - offY);
      this.style.left = `${this.x}px`;
      this.style.top = `${this.y}px`;
    };
    const up = (ev: PointerEvent) => {
      (e.target as Element).releasePointerCapture(e.pointerId);
      this.dragging = false;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      this.dispatchEvent(new CustomEvent('cr-move', { detail: { x: this.x, y: this.y }, bubbles: true, composed: true }));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  private onResizePointerDown(edge: Edge) {
    return (e: PointerEvent) => {
      this.bringToFront();
      this.resizing = edge;
      const start = { x: e.clientX, y: e.clientY, w: this.w, h: this.h, left: this.x, top: this.y };
      (e.target as Element).setPointerCapture(e.pointerId);

      const move = (ev: PointerEvent) => {
        const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
        let { w, h, left, top } = start;

        if (edge?.includes('e')) w = Math.max(220, start.w + dx);
        if (edge?.includes('s')) h = Math.max(140, start.h + dy);
        if (edge?.includes('w')) { w = Math.max(220, start.w - dx); left = start.left + dx; }
        if (edge?.includes('n')) { h = Math.max(140, start.h - dy); top = start.top + dy; }

        this.w = w; this.h = h; this.x = Math.max(0, left); this.y = Math.max(0, top);
        this.style.width = `${this.w}px`;
        this.style.height = `${this.h}px`;
        this.style.left = `${this.x}px`;
        this.style.top = `${this.y}px`;
      };

      const up = () => {
        (e.target as Element).releasePointerCapture(e.pointerId);
        this.resizing = null;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        this.dispatchEvent(new CustomEvent('cr-resize', { detail: { x: this.x, y: this.y, w: this.w, h: this.h }, bubbles: true, composed: true }));
      };

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    };
  }

  private close() {
    this.dispatchEvent(new CustomEvent('cr-close', { bubbles: true, composed: true }));
    this.remove();
  }

  render() {
    return html`
      <div class="frame" @pointerdown=${() => this.bringToFront()}>
        <div class="header" @pointerdown=${(e:PointerEvent)=>this.onHeaderPointerDown(e)}>
          <div class="title">${this.title}</div>
          ${this.minimizable ? html`<button class="btn" @click=${() => (this.style.display='none')}>—</button>` : nothing}
          ${this.closable ? html`<button class="btn primary" @click=${this.close}>×</button>` : nothing}
        </div>
        <section class="content"><slot></slot></section>
        <footer class="footer"><slot name="status"></slot></footer>
      </div>
      <!-- resize handles -->
      <div class="handle n"  @pointerdown=${this.onResizePointerDown('n')}></div>
      <div class="handle s"  @pointerdown=${this.onResizePointerDown('s')}></div>
      <div class="handle e"  @pointerdown=${this.onResizePointerDown('e')}></div>
      <div class="handle w"  @pointerdown=${this.onResizePointerDown('w')}></div>
      <div class="handle ne" @pointerdown=${this.onResizePointerDown('ne')}></div>
      <div class="handle nw" @pointerdown=${this.onResizePointerDown('nw')}></div>
      <div class="handle se" @pointerdown=${this.onResizePointerDown('se')}></div>
      <div class="handle sw" @pointerdown=${this.onResizePointerDown('sw')}></div>
    `;
  }
}

declare global { interface HTMLElementTagNameMap { 'cr-window': CrWindow } }
