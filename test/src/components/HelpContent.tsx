import { KINDS, KIND_DESC, KIND_NAMES, MOD_INFO, type Modifier } from '../game/types';
import { spriteURL } from '../game/sprites';
import { SHAPES, makeShape } from '../game/pieces';
import { PiecePreview } from './PiecePreview';

export function HelpContent() {
  const mods: Modifier[] = ['wind', 'gust', 'dark', 'rush', 'jitter', 'sky', 'auto'];
  const shapeIds = Object.keys(SHAPES).filter((id) => id !== 'cornerR');
  return (
    <div className="flex flex-col gap-5 text-[11px] leading-[1.8]">
      <section>
        <h3 className="mb-2 text-[10px] text-accent">ЦЕЛЬ</h3>
        <p>
          Кран качается над площадкой. Сбрасывай ящики так, чтобы заполнять ряды — <span className="text-accent-2">полный ряд исчезает</span>.
          Собери нужное число линий, чтобы пройти уровень. Всего 40 уровней в четырёх мирах.
        </p>
      </section>
      <section>
        <h3 className="mb-2 text-[10px] text-accent">УПРАВЛЕНИЕ</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="border-2 border-line p-3">
            <div className="mb-1 text-muted">Клавиатура</div>
            <div>← → или A D — кран</div>
            <div>ПРОБЕЛ / ↓ — сброс</div>
            <div>ESC — пауза, M — звук</div>
          </div>
          <div className="border-2 border-line p-3">
            <div className="mb-1 text-muted">Геймпад</div>
            <div>Стик / крестовина — кран</div>
            <div>A, B, X, RB — сброс</div>
            <div>Start — пауза, Select — звук</div>
          </div>
          <div className="border-2 border-line p-3">
            <div className="mb-1 text-muted">Телефон</div>
            <div>◀ ▶ — держи кнопки</div>
            <div>СБРОС или тап по полю</div>
            <div>Кнопка II — пауза</div>
          </div>
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-[10px] text-accent">ЯЩИКИ</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {KINDS.map((k) => (
            <div key={k} className="flex items-center gap-3 border-2 border-line p-2">
              <img src={spriteURL(k)} alt="" width={32} height={32} className="pixel shrink-0" />
              <div>
                <div className="text-accent-2">{KIND_NAMES[k]}</div>
                <div className="text-[10px] text-muted">{KIND_DESC[k]}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-[10px] text-accent">ФИГУРЫ И ГРУЗ, КОТОРЫЙ ПАДАЕТ САМ</h3>
        <p className="mb-3">
          Кран носит не только одиночные ящики, но и <span className="text-accent-2">фигуры из 2–4 ящиков</span>. Коснувшись стака,
          фигура рассыпается — ящики над пустотами сами осыпаются по своим колонкам. На некоторых уровнях груз
          <span className="text-accent-2"> падает с неба на парашютах</span> (метка ▼ над колонкой), а «нетерпеливый» кран сам
          бросает груз, когда кончится шкала под ним.
        </p>
        <div className="flex flex-wrap items-end gap-4">
          {shapeIds.map((id) => (
            <div key={id} className="flex flex-col items-center gap-1">
              <PiecePreview piece={makeShape(id, 'wood')} cell={14} />
              <span className="text-[8px] text-muted">{SHAPES[id].name}</span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-[10px] text-accent">ОПАСНОСТЬ</h3>
        <p>
          Ящик мимо площадки — <span className="text-danger">минус жизнь</span>. Стак достиг потолка — минус жизнь, верх срезается.
          На уровнях на время таймер обнуляется вместе с жизнью. Всего 3 жизни на уровень.
        </p>
      </section>
      <section>
        <h3 className="mb-2 text-[10px] text-accent">МОДИФИКАТОРЫ УРОВНЕЙ</h3>
        <ul className="flex flex-col gap-1">
          {mods.map((m) => (
            <li key={m}>
              <span className="chip mr-2">{MOD_INFO[m].name}</span>
              <span className="text-muted">{MOD_INFO[m].desc}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="mb-2 text-[10px] text-accent">ОЧКИ</h3>
        <p>
          Линия 100, две 300, три 600, четыре 1000 — умножается на номер уровня. Серии линий подряд дают комбо ×1.25 за шаг.
          Ящик +10, разрушено взрывом +25, золотой в линии +300. За уровень: +1000, +500 за каждую жизнь, +10 за секунду остатка таймера.
        </p>
      </section>
    </div>
  );
}
