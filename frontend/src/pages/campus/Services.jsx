import { Link } from 'react-router-dom';
import { currentUser } from '../../campusApi';
import { PageHeader } from '../../components/ui';
import { servicesFor } from './catalog';

const GROUP_ICONS = { Academic: '📚', 'Food court': '🍽️', 'Campus life': '🌍' };

// All campus services the logged-in user can use, grouped
export default function Services() {
  const services = servicesFor(currentUser().role);
  const groups = [...new Set(services.map((s) => s.group))];

  return (
    <main className="page page-wide">
      <PageHeader title="Campus services" subtitle="Everything else GIU App can do for you." />
      {groups.map((group) => (
        <section key={group} className="service-group">
          <h2 className="section-title">{GROUP_ICONS[group]} {group}</h2>
          <div className="tiles">
            {services.filter((s) => s.group === group).map((s) => (
              <Link key={s.path} to={s.path} className="tile">
                <span className="tile-icon">{s.icon}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <span className="tile-go">Open →</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
