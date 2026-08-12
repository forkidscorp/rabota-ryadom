import Link from "next/link";

export default function StatusNotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-cream px-4">
      <div className="card max-w-lg text-center">
        <h1 className="text-2xl font-black">Ссылка устарела или недействительна</h1>
        <p className="mt-3 text-muted">Вернитесь к анкете и заполните её ещё раз.</p>
        <Link href="/apply" className="primary-button mt-6">Заполнить анкету</Link>
      </div>
    </main>
  );
}
