"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="grid min-h-screen place-items-center bg-cream px-4"><div className="card max-w-lg text-center"><h1 className="text-2xl font-black">Что-то пошло не так</h1><p className="mt-3 text-muted">Попробуйте повторить действие. Если ошибка сохранится, вернитесь к анкете позже.</p><button onClick={reset} className="primary-button mt-6">Попробовать снова</button></div></main>;
}
