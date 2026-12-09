import { useEffect, useState } from 'react';
import { I18nProvider } from './core/i18n';
import { HubHeader, type LabId } from './components/HubHeader';
import { SunEarthMoonLab } from './labs/sun-earth-moon/SunEarthMoonLab';
import { BigBangLab } from './labs/big-bang/BigBangLab';
import { BlackHoleLab } from './labs/black-hole/BlackHoleLab';
import { SpaceStationLab } from './labs/space-station/SpaceStationLab';

function initialLabFromHash(): LabId {
  if (typeof window !== 'undefined') {
    if (window.location.hash === '#big-bang') return 'big-bang';
    if (window.location.hash === '#black-hole') return 'black-hole';
    if (window.location.hash === '#space-station') return 'space-station';
  }
  return 'sun-earth-moon';
}

export default function App() {
  const [activeLab, setActiveLab] = useState<LabId>(initialLabFromHash);

  useEffect(() => {
    const onHash = () => setActiveLab(initialLabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const handleSelectLab = (lab: LabId) => {
    setActiveLab(lab);
    window.history.replaceState(null, '', `#${lab}`);
  };

  return (
    <I18nProvider>
      <div className="app-shell">
        <HubHeader activeLab={activeLab} onSelectLab={handleSelectLab} />
        {activeLab === 'sun-earth-moon' ? (
          <SunEarthMoonLab />
        ) : activeLab === 'big-bang' ? (
          <BigBangLab />
        ) : activeLab === 'black-hole' ? (
          <BlackHoleLab />
        ) : (
          <SpaceStationLab />
        )}
      </div>
    </I18nProvider>
  );
}
