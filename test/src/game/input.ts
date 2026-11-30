export type Action = 'left' | 'right' | 'up' | 'down' | 'action' | 'pause' | 'mute' | 'grab';

const KEY_MAP: Record<string, Action> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'action',
  Enter: 'action',
  NumpadEnter: 'action',
  KeyX: 'action',
  KeyJ: 'action',
  Escape: 'pause',
  KeyP: 'pause',
  KeyM: 'mute',
  ShiftLeft: 'grab',
  ShiftRight: 'grab',
  KeyE: 'grab',
};

export class InputManager {
  private keys = new Set<string>();
  private touch = new Set<Action>();
  private pad = new Set<Action>();
  private padPrev = new Set<Action>();
  private queue: Action[] = [];
  private attached = false;
  private mode: 'crane' | 'warehouse' = 'crane';

  private onKeyDown = (e: KeyboardEvent): void => {
    const a = KEY_MAP[e.code];
    if (!a) return;
    e.preventDefault();
    if (e.repeat) return;
    this.keys.add(e.code);
    this.queue.push(a);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.touch.clear();
    this.pad.clear();
    this.padPrev.clear();
    this.queue = [];
  };

  setMode(mode: 'crane' | 'warehouse'): void {
    this.onBlur();
    this.mode = mode;
  }

  attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  /** Экранные кнопки. */
  setTouch(a: Action, down: boolean): void {
    if (down) {
      if (!this.touch.has(a)) this.queue.push(a);
      this.touch.add(a);
    } else {
      this.touch.delete(a);
    }
  }

  /** Опрос геймпада — вызывается раз в кадр. */
  poll(): void {
    this.padPrev = new Set(this.pad);
    this.pad.clear();
    let pads: (Gamepad | null)[] = [];
    try {
      pads = navigator.getGamepads ? navigator.getGamepads() : [];
    } catch {
      pads = [];
    }
    for (const p of pads) {
      if (!p) continue;
      const ax = p.axes[0] ?? 0;
      const ay = p.axes[1] ?? 0;
      const b = (i: number): boolean => !!p.buttons[i]?.pressed;
      if (ax < -0.45 || b(14)) this.pad.add('left');
      if (ax > 0.45 || b(15)) this.pad.add('right');
      if (ay < -0.45 || b(12)) this.pad.add('up');
      if (ay > 0.45 || b(13)) this.pad.add('down');
      if (this.mode === 'warehouse') {
        if (b(0) || b(3)) this.pad.add('action');
        if (b(1) || b(2) || b(4) || b(5) || b(6) || b(7)) this.pad.add('grab');
      } else if (b(0) || b(1) || b(2) || b(3) || b(5) || b(7)) this.pad.add('action');
      if (b(9)) this.pad.add('pause');
      if (b(8)) this.pad.add('mute');
      if (this.pad.size > 0) break;
    }
    for (const a of this.pad) {
      if (!this.padPrev.has(a)) this.queue.push(a);
    }
  }

  held(a: Action): boolean {
    return [...this.keys].some((code) => KEY_MAP[code] === a) || this.touch.has(a) || this.pad.has(a);
  }

  /** Возвращает нажатия (фронты) с прошлого кадра. */
  consume(): Action[] {
    if (this.queue.length === 0) return EMPTY;
    const q = this.queue;
    this.queue = [];
    return q;
  }

  clear(): void {
    this.queue = [];
  }
}

const EMPTY: Action[] = [];

export const input = new InputManager();
