import { DisclosureClient } from '@/components/disclosure-client';
import { PageHero } from '@/components/page-hero';

export default function DisclosurePage(){
  return <><PageHero title="Раскрытие информации"/><section className="content-section"><div className="container-site"><DisclosureClient/></div></section></>;
}
