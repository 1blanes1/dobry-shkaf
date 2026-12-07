import type { ReactNode } from 'react';

import './RoleHero.css';

export interface HeroStat {
  label: string;
  value: ReactNode;
}

interface RoleHeroProps {
  badge?: string;
  title: string;
  text?: string;
  stats?: HeroStat[];
  action?: ReactNode;
}

/** Зелёный баннер раздела с цифрами — как в макете (приёмка, склад, смены, модерация) */
export function RoleHero({ badge, title, text, stats, action }: RoleHeroProps) {
  return (
    <section className="role-hero">
      <div className="role-hero__top">
        <div className="role-hero__content">
          {badge && <span className="role-hero__badge">{badge}</span>}
          <h1>{title}</h1>
          {text && <p>{text}</p>}
        </div>
        {action && <div className="role-hero__action">{action}</div>}
      </div>

      {stats && stats.length > 0 && (
        <div className="role-hero__stats">
          {stats.map((stat) => (
            <div key={stat.label} className="role-hero__stat">
              <span className="role-hero__stat-label">{stat.label}</span>
              <span className="role-hero__stat-value">{stat.value}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
