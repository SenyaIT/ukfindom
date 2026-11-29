import Image from 'next/image';

export default function Home() {
  return (
    <main className="picture-only-page" aria-label="Главная">
      <div className="picture-only-frame">
        <Image
          src="/images/hero-finance.png"
          alt="Финансовая аналитика"
          width={1600}
          height={900}
          priority
        />
      </div>
    </main>
  );
}
