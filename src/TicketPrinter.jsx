import { useEffect, useRef, useState } from 'react';
import './TicketPrinter.css';

const UNIT = 'mm';

function parseDim(value) {
  const m = value.replace(/,/g, '.').match(/(\d+(?:\.\d+)?)\s*[*xX×]\s*(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const w = parseFloat(m[1]);
  const h = parseFloat(m[2]);
  return w > 0 && h > 0 ? { w: w + UNIT, h: h + UNIT } : null;
}

// nom de la boutique : petit, réduit s'il est long
function shopSize(size, name) {
  const w = parseFloat(size.w);
  const h = parseFloat(size.h);
  return Math.min(h * 0.14, (w * 1.5) / Math.max(name.length, 1)) + UNIT;
}

// plus grande taille de police qui tient dans le ticket
function fitText(el) {
  let lo = 1, hi = 400, best = 1;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    el.style.fontSize = mid + 'px';
    if (el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1) {
      best = lo = mid;
    } else {
      hi = mid;
    }
  }
  el.style.fontSize = best + 'px';
  return best;
}

export default function TicketPrinter() {
  const [dim, setDim] = useState('40*20');
  const [shop, setShop] = useState('Boutique de princesse');
  const [text, setText] = useState('');
  const [size, setSize] = useState(() => parseDim('40*20'));
  const ticketRef = useRef(null);
  const holderRef = useRef(null);
  const bodyRef = useRef(null);
  const fontRef = useRef(12);
  const valid = parseDim(dim) !== null;

  const onDimChange = (e) => {
    setDim(e.target.value);
    const next = parseDim(e.target.value);
    if (next) setSize(next);
  };

  useEffect(() => {
    const update = () => {
      const t = ticketRef.current;
      const holder = holderRef.current;
      fontRef.current = fitText(bodyRef.current);
      const maxW = holder.parentElement.clientWidth - 42; // largeur de la zone d'aperçu
      const s = Math.min(maxW / t.offsetWidth, 360 / t.offsetHeight, 4);
      t.style.transform = `scale(${s})`;
      holder.style.width = t.offsetWidth * s + 'px';
      holder.style.height = t.offsetHeight * s + 'px';
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [size, text, shop]);

  // impression dans une iframe isolée : seul le ticket est imprimé
  const print = () => {
    const { w, h } = size;
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(frame);

    const doc = frame.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      @page{size:${w} ${h};margin:0}
      html,body{margin:0;padding:0;background:#fff}
      #t{width:${w};height:${h};box-sizing:border-box;padding:1mm;overflow:hidden;display:flex;flex-direction:column;text-align:center;color:#000;font-family:Arial,Helvetica,sans-serif;font-weight:700}
      #s{line-height:1.2;white-space:nowrap;overflow:hidden;font-size:${shopSize(size, shop)}}
      #b{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;white-space:pre-wrap;font-size:${fontRef.current}px;line-height:1.15}
    </style></head><body><div id="t">${shop ? '<div id="s"></div>' : ''}<div id="b"></div></div></body></html>`);
    doc.close();
    if (shop) doc.getElementById('s').textContent = shop;
    doc.getElementById('b').textContent = text;

    setTimeout(() => {
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 1000);
    }, 250);
  };

  return (
    <div className="tk">
      <main className="wrap">
        <header>
          <img src="./favicon.svg" alt="" width="44" height="44" />
          <div>
            <h1>Impression de ticket</h1>
            <p>Saisissez la dimension et le texte, puis imprimez.</p>
          </div>
        </header>

        <div className="card">
          <label>
            <span>Dimension du papier <small>— en mm, largeur*hauteur</small></span>
            <input value={dim} onChange={onDimChange} autoComplete="off" />
          </label>
          <label>
            Nom de la boutique
            <input value={shop} onChange={(e) => setShop(e.target.value)} placeholder="Nom de la boutique" autoComplete="off" />
          </label>
          <label>
            Texte du ticket
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Texte à écrire sur le ticket" />
          </label>
          {!valid && <div className="err" role="alert">Format invalide. Exemple : 40*20</div>}
          <button type="button" onClick={print} disabled={!valid}>Imprimer</button>
        </div>

        <section className="preview">
          <div className="preview-title">Aperçu</div>
          <div className="stage">
            <div id="holder" ref={holderRef}>
              <div id="ticket" ref={ticketRef} style={{ width: size.w, height: size.h }}>
                {shop && <div className="shop" style={{ fontSize: shopSize(size, shop) }}>{shop}</div>}
                <div className="body" ref={bodyRef}>{text}</div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}