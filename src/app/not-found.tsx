import Link from "next/link";

export default function NotFound() {
  return <main className="grid min-h-screen place-items-center bg-cream px-4"><div className="card max-w-lg text-center"><div className="text-5xl">404</div><h1 className="mt-4 text-2xl font-black">Страница не найдена</h1><p className="mt-3 text-muted">Ссылка могла устареть или содержать ошибку.</p><Link href="/apply" className="primary-button mt-6">Заполнить анкету</Link></div></main>;
}
