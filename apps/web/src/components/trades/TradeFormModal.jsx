import { useEffect, useMemo, useRef, useState } from 'react';
import { newTradeId, pnlOf, pctOf, toIsoDate, parseAmount, investedFromSale } from '../../lib/trades.js';
import { formatEur, formatPctSigned, toneOf } from './tradeFormat.js';

const TRADE_SIDES = ['Acció', 'Long', 'Short'];

export default function TradeFormModal({ recentAssets, onSave, onClose }) {
  const [asset, setAsset] = useState('');
  const [type, setType] = useState('Acció');
  const [{ today, yesterday }] = useState(() => {
    const d = new Date();
    const y = new Date(d);
    y.setDate(d.getDate() - 1);
    return { today: toIsoDate(d), yesterday: toIsoDate(y) };
  });
  const [closeDate, setCloseDate] = useState(today);
  const [pickOther, setPickOther] = useState(false);
  const dateInputRef = useRef(null);
  const dateMode = pickOther ? 'other' : closeDate === yesterday ? 'yesterday' : 'today';
  const chooseDate = (mode) => {
    if (mode === 'other') {
      setPickOther(true);
      return;
    }
    setPickOther(false);
    setCloseDate(mode === 'yesterday' ? yesterday : today);
  };

  // Opening "Altra data" shows the native calendar straight away where the browser allows it.
  useEffect(() => {
    if (!pickOther) return;
    const el = dateInputRef.current;
    el?.focus();
    try { el?.showPicker?.(); } catch { /* not allowed or not supported: the field is still there */ }
  }, [pickOther]);
  const [received, setReceived] = useState('');
  const [profit, setProfit] = useState('');
  const [isLoss, setIsLoss] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Typing or pasting "-3,61" switches to Pèrdua and "+19,13" to Guany; the field itself keeps the amount without sign.
  const onProfitChange = (v) => {
    if (/[-−–]/.test(v)) setIsLoss(true);
    else if (v.includes('+')) setIsLoss(false);
    setProfit(v.replace(/[-−–+]/g, ''));
  };

  const rec = parseAmount(received);
  const profitAbs = parseAmount(profit);
  const signedProfit = profitAbs == null ? null : (isLoss ? -Math.abs(profitAbs) : Math.abs(profitAbs));
  const inv = rec == null || signedProfit == null ? null : investedFromSale(rec, signedProfit);
  const preview = useMemo(() => {
    if (inv == null || inv <= 0) return null;
    const t = { invested: inv, received: rec };
    return { invested: inv, pnl: pnlOf(t), pct: pctOf(t) };
  }, [inv, rec]);

  // Trade Republic shows "Beneficio 5,75 %" right next to "Beneficios 19,13 €": catch the % being typed here.
  const typedPct = profit.includes('%');

  const valid = !typedPct && asset.trim() && closeDate && rec != null && rec >= 0 && inv != null && inv > 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({ id: newTradeId(), asset: asset.trim(), type, closeDate, invested: inv, received: rec, notes: notes.trim() });
      onClose();
    } catch (err) {
      setError(err.message || 'No s\'ha pogut desar');
      setSaving(false);
    }
  };

  const label = 'block text-xs font-medium text-text-secondary mb-1.5';
  const field = 'w-full rounded-xl bg-white/[0.05] border border-white/[0.12] px-3.5 py-2.5 text-[15px] text-text-primary placeholder:text-text-secondary/50 outline-none focus:border-brand/60 focus:bg-white/[0.08] transition-colors [color-scheme:dark]';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center glass-overlay" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="glass-card w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-b-none sm:rounded-b-[1.25rem] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] space-y-4"
        aria-label="Nova operació"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Nova operació tancada</h2>
          <button type="button" onClick={onClose} className="min-h-10 min-w-10 -mr-2 rounded-lg text-text-secondary hover:text-text-primary" aria-label="Tancar">✕</button>
        </div>

        <div>
          <label className={label} htmlFor="trade-asset">Empresa o actiu</label>
          <input id="trade-asset" className={field} list="trade-assets" placeholder="Amazon, Nvidia, MSCI World…" value={asset} onChange={(e) => setAsset(e.target.value)} autoComplete="off" />
          <datalist id="trade-assets">{recentAssets.map((a) => <option key={a} value={a} />)}</datalist>
          {recentAssets.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Recents">
              {recentAssets.map((a) => {
                const on = asset.trim().toLowerCase() === a.toLowerCase();
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAsset(a)}
                    aria-pressed={on}
                    className={`min-h-9 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${on ? 'border-brand/60 bg-brand/15 text-brand' : 'border-white/[0.12] bg-white/[0.05] text-text-secondary hover:text-text-primary hover:bg-white/[0.09]'}`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div>
          <span className={label}>Posició</span>
          <div className="glass-segmented" role="radiogroup" aria-label="Posició">
            {TRADE_SIDES.map((tp) => (
              <button
                key={tp}
                type="button"
                role="radio"
                aria-checked={type === tp}
                onClick={() => setType(tp)}
                className={`glass-segmented-item flex-1 min-h-10 px-3 py-2 text-sm font-medium ${type === tp ? 'glass-segmented-item-active' : ''}`}
              >
                {tp}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className={label}>Data de venda</span>
          <div className="glass-segmented" role="radiogroup" aria-label="Data de venda">
            {[['today', 'Avui'], ['yesterday', 'Ahir'], ['other', 'Altra data']].map(([mode, txt]) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={dateMode === mode}
                onClick={() => chooseDate(mode)}
                className={`glass-segmented-item flex-1 min-h-10 px-3 py-2 text-sm font-medium ${dateMode === mode ? 'glass-segmented-item-active' : ''}`}
              >
                {txt}
              </button>
            ))}
          </div>
          {pickOther ? (
            <input
              ref={dateInputRef}
              id="trade-date"
              type="date"
              aria-label="Tria la data de venda"
              className={`${field} mt-2`}
              max={today}
              value={closeDate}
              onChange={(e) => setCloseDate(e.target.value)}
            />
          ) : null}
        </div>

        <div>
          <label className={label} htmlFor="trade-received">Has rebut <span className="text-text-secondary/60">(«Recibiste»)</span></label>
          <input id="trade-received" className={field} inputMode="decimal" enterKeyHint="next" placeholder="351,03 €" value={received} onChange={(e) => setReceived(e.target.value)} />
        </div>

        <div>
          <label className={label} htmlFor="trade-profit">Benefici en € <span className="text-text-secondary/60">(«Beneficios»)</span></label>
          <div className="flex gap-2">
            <div className="glass-segmented shrink-0" role="radiogroup" aria-label="Guany o pèrdua">
              {[[false, '▲ Guany'], [true, '▼ Pèrdua']].map(([loss, txt]) => (
                <button
                  key={txt}
                  type="button"
                  role="radio"
                  aria-checked={isLoss === loss}
                  onClick={() => setIsLoss(loss)}
                  className={`glass-segmented-item min-h-10 px-3 py-2 text-sm font-medium ${isLoss === loss ? `glass-segmented-item-active ${loss ? 'text-negative' : 'text-positive'}` : ''}`}
                >
                  {txt}
                </button>
              ))}
            </div>
            <div className="relative flex-1 min-w-0">
              <span aria-hidden className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] font-semibold ${isLoss ? 'text-negative' : 'text-positive'}`}>{isLoss ? '−' : '+'}</span>
              <input id="trade-profit" className={`${field} pl-8 font-semibold ${profit.trim() ? (isLoss ? '!text-negative' : '!text-positive') : ''}`} inputMode="decimal" enterKeyHint="done" placeholder="19,13 €" value={profit} onChange={(e) => onProfitChange(e.target.value)} aria-describedby="trade-profit-hint" />
            </div>
          </div>
          <p id="trade-profit-hint" className={`mt-1.5 text-[11px] ${typedPct ? 'text-negative font-medium' : 'text-text-secondary/70'}`}>
            {typedPct ? 'Aquí va l\'import en €, no el %. A Trade Republic és el número de «Beneficios» (el que porta €).' : 'A Trade Republic, el número amb € de «Beneficios», no el %.'}
          </p>
        </div>

        <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] px-4 py-3" aria-live="polite">
          {preview ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs text-text-secondary">Benefici</div>
                  <div className={`text-lg font-semibold tabular-nums ${toneOf(preview.pnl)}`}>{formatPctSigned(preview.pct, 2)}</div>
                </div>
                <div>
                  <div className="text-xs text-text-secondary">Benefici en €</div>
                  <div className={`text-lg font-semibold tabular-nums ${toneOf(preview.pnl)}`}>{formatEur(preview.pnl, { sign: true })}</div>
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between text-xs text-text-secondary">
                <span>Havies invertit</span>
                <span className="tabular-nums">{formatEur(preview.invested)}</span>
              </div>
              <p className="mt-1.5 text-[11px] text-text-secondary/70">El % hauria de coincidir amb el de Trade Republic (pot variar 0,01 per arrodoniment).</p>
            </>
          ) : (
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-text-secondary">Rendiment</span>
              <span className="text-sm text-text-secondary/60">{inv != null && inv <= 0 ? 'Revisa els imports' : 'Omple «Recibiste» i «Beneficios»'}</span>
            </div>
          )}
        </div>

        <div>
          <label className={label} htmlFor="trade-notes">Notes (opcional)</label>
          <input id="trade-notes" className={field} placeholder="Per què vaig entrar / sortir…" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        {error ? <p className="text-negative text-xs">{error}</p> : null}

        <button
          type="submit"
          disabled={!valid || saving}
          className="w-full rounded-xl bg-brand/90 hover:bg-brand text-slate-950 font-semibold py-3 transition-all active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100"
        >
          {saving ? 'Desant…' : 'Desar operació'}
        </button>
      </form>
    </div>
  );
}
