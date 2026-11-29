import { BriefcaseBusiness, Landmark, LineChart } from 'lucide-react';
import { services } from '@/lib/site-data';
const icons = [BriefcaseBusiness, Landmark, LineChart];
export function FundCards() {
  return <div className="fund-service-grid">{services.map((service, index) => { const Icon = icons[index]; return <article key={service.id} className="fund-service-card"><div className="fund-service-icon"><Icon size={38} strokeWidth={1.2}/></div><h3>{service.title}</h3><p>{service.description}</p></article>; })}</div>;
}
