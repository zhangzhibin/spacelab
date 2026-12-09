import { Disc, Flame, Languages, Orbit, Sparkles, Wrench } from 'lucide-react';
import { useLocale } from '../core/i18n';

export type LabId = 'sun-earth-moon' | 'big-bang' | 'black-hole' | 'space-station';

interface HubHeaderProps {
  activeLab: LabId;
  onSelectLab: (lab: LabId) => void;
}

export function HubHeader({ activeLab, onSelectLab }: HubHeaderProps) {
  const { locale, toggleLocale, t } = useLocale();

  return (
    <header className="hub-header">
      <div className="hub-brand">
        <div className="hub-logo">
          <Orbit size={16} />
        </div>
        <span className="hub-title">SpaceLab</span>
        <span className="hub-subtitle">{t.hub.subtitle}</span>
      </div>

      <nav className="hub-nav" aria-label={t.hub.navAria}>
        <button
          className={`nav-pill ${activeLab === 'sun-earth-moon' ? 'active' : ''}`}
          onClick={() => onSelectLab('sun-earth-moon')}
        >
          <Sparkles size={13} />
          <span>{t.hub.lab1}</span>
        </button>
        <button
          className={`nav-pill ${activeLab === 'big-bang' ? 'active' : ''}`}
          onClick={() => onSelectLab('big-bang')}
        >
          <Flame size={13} />
          <span>{t.hub.lab2}</span>
        </button>
        <button
          className={`nav-pill ${activeLab === 'black-hole' ? 'active' : ''}`}
          onClick={() => onSelectLab('black-hole')}
        >
          <Disc size={13} />
          <span>{t.hub.lab3}</span>
        </button>
        <button
          className={`nav-pill ${activeLab === 'space-station' ? 'active' : ''}`}
          onClick={() => onSelectLab('space-station')}
        >
          <Wrench size={13} />
          <span>{t.hub.lab4}</span>
        </button>
        <button
          className="nav-pill"
          onClick={toggleLocale}
          title={locale === 'zh' ? 'Switch to English' : '切换为中文'}
          aria-label={locale === 'zh' ? 'Switch to English' : '切换为中文'}
        >
          <Languages size={13} color="#48d1ff" />
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
            {locale === 'zh' ? '中 / EN' : 'EN / 中'}
          </span>
        </button>
      </nav>
    </header>
  );
}
