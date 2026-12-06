import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney, formatChange } from '../utils/formatters.js';
import revolutLogo from '../assets/logos/revolut.png';
import flexibleLogo from '../assets/logos/flex.png';
import bbvaLogo from '../assets/logos/bbva.png';

const LOGOS = { revolut: revolutLogo, flexible: flexibleLogo, bbva: bbvaLogo };

function accountLabel({ category, entity }) {
  if (category === 'Cuenta compartida flexible') return 'Viatges i imprevistos';
  if (entity.toLowerCase() === 'bbva') return 'Hipoteca i rebuts';
  if (entity.toLowerCase() === 'revolut') return 'Despeses del dia a dia';
  return entity;
}

function accountOrder({ category, entity }) {
  if (category === 'Cuenta compartida flexible') return 2;
  return entity.toLowerCase() === 'bbva' ? 1 : 0;
}

function logoKey({ category, entity }) {
  if (category === 'Cuenta compartida flexible') return 'flexible';
  return entity.toLowerCase();
}

function Logo({ account }) {
  const src = LOGOS[logoKey(account)];
  if (logoKey(account) === 'flexible') return <span role="img" aria-label="Viatges" className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/10 text-base">✈️</span>;
  if (!src) return <span aria-hidden="true" className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/10 text-[9px] font-bold">{account.entity.slice(0, 2).toUpperCase()}</span>;
  return <img src={src} alt={account.entity} className="h-7 w-7 shrink-0 rounded-md bg-white object-cover" />;
}

export default function SharedFundAccounts({ accounts, previousAccounts }) {
  const { hideMoney } = usePrivacy();
  if (!accounts?.length) return null;
  const sorted = [...accounts].sort((a, b) => accountOrder(a) - accountOrder(b));
  return (
    <ul className="mt-3 space-y-2.5 border-t border-white/[0.08] pt-3">
        {sorted.map(account => {
          const key = `${account.category}|${account.entity}`;
          const previous = previousAccounts ? previousAccounts[key]?.amount ?? 0 : null;
          const delta = previous == null ? null : account.amount - previous;
          return (
            <li key={key} className="flex items-center gap-2.5 text-xs sm:text-sm">
              <Logo account={account} />
              <span className="min-w-0 flex-1 truncate">{accountLabel(account) || <span className="sr-only">{account.entity}</span>}</span>
              <span className="shrink-0 text-right tabular-nums">
                <span className="block font-medium text-text-primary">{hideMoney ? '••••' : formatMoney(account.amount)}</span>
                {delta != null && delta !== 0 && (
                  <span className={`block text-[10px] sm:text-xs ${delta > 0 ? 'text-positive' : 'text-negative'}`}>
                    {hideMoney ? (delta > 0 ? '↑' : '↓') : formatChange(delta)}
                  </span>
                )}
              </span>
            </li>
          );
        })}
    </ul>
  );
}
