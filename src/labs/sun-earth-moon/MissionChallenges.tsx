import { CheckCircle2, Circle, Sparkles } from 'lucide-react';
import type { SunEarthMoonState } from '../../core/astro-sim';
import { useLocale } from '../../core/i18n';

export interface ScienceMission {
  id: string;
  check: (
    state: SunEarthMoonState,
    opts: { showTides: boolean; useRealInclination: boolean; axialTiltEnabled: boolean },
  ) => boolean;
}

export const SCIENCE_MISSIONS: ScienceMission[] = [
  {
    id: 'summer-solstice',
    check: (st, o) => o.axialTiltEnabled && st.subsolarLatDeg >= 21,
  },
  {
    id: 'spring-tide',
    check: (st, o) => o.showTides && st.moonPhaseKey === 'full' && st.tideKind === 'spring',
  },
  {
    id: 'solar-eclipse',
    check: (st) => st.eclipse === 'solar-total',
  },
  {
    id: 'blood-moon',
    check: (st) => st.eclipse === 'lunar-total',
  },
  {
    id: 'inclination-experiment',
    check: (_st, o) => !o.useRealInclination,
  },
];

interface MissionChallengesProps {
  completedIds: Set<string>;
}

export function MissionChallenges({ completedIds }: MissionChallengesProps) {
  const { t } = useLocale();

  return (
    <div>
      <div className="section-label" style={{ marginBottom: 8 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Sparkles size={13} color="#ffbb44" />
          {t.missions.heading}
        </span>
        <span style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>
          {completedIds.size}/{SCIENCE_MISSIONS.length}
        </span>
      </div>
      <div className="mission-list">
        {SCIENCE_MISSIONS.map((m) => {
          const done = completedIds.has(m.id);
          const copy = t.missions.items[m.id];
          return (
            <div key={m.id} className={`mission-item ${done ? 'done' : ''}`}>
              <div className="mission-head">
                <span>{copy.title}</span>
                {done ? (
                  <CheckCircle2 size={15} color="#34d399" style={{ flexShrink: 0 }} />
                ) : (
                  <Circle size={14} color="#6e82a8" style={{ flexShrink: 0 }} />
                )}
              </div>
              {done ? (
                <div className="mission-fact">{copy.fact}</div>
              ) : (
                <div className="mission-hint">{copy.hint}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
