import Link from 'next/link';

export function PageHero({ title, text }: { title: string; text?: string }) {
  return (
    <section className="page-heading">
      <div className="container-site">
        <div className="breadcrumb"><Link href="/">Главная</Link><span>/</span><span>{title}</span></div>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
    </section>
  );
}
