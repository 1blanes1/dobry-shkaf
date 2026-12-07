import { RoleHero } from './RoleHero.tsx';

interface ComingSoonProps {
  badge: string;
  title: string;
  text: string;
  items: string[];
}

/** Раздел из макета, который появится на следующем этапе */
export function ComingSoon({ badge, title, text, items }: ComingSoonProps) {
  return (
    <section>
      <RoleHero badge={badge} title={title} text={text} />
      <div className="panel">
        <h2>Раздел в разработке — следующий этап</h2>
        <p className="panel-muted">По макету здесь будет:</p>
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
