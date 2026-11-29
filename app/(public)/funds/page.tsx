import Image from 'next/image';
import { PageHero } from '@/components/page-hero';

export default function FundsPage() {
  return (
    <>
      <PageHero title="ПИФы" />
      <main className="picture-only-page" aria-label="ПИФы">
      <div className="picture-only-frame pif-picture-frame">
        <Image
          src="/images/hero-finance.png"
          alt="Управление активами и паевыми инвестиционными фондами"
          width={1600}
          height={900}
          priority
        />
      </div>
      </main>
    </>
  );
}
