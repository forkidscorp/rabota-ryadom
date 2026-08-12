"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function AdminLoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true); setError("");
    const response = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) });
    const payload = await response.json();
    setLoading(false);
    if (!response.ok) return setError(payload.error || "Не удалось войти");
    router.replace("/admin"); router.refresh();
  }

  return (
    <form onSubmit={submit} className="card w-full max-w-md">
      <div className="mb-7"><p className="text-sm font-bold text-brand">Работа рядом</p><h1 className="mt-2 text-3xl font-black tracking-tight">Вход в админ-панель</h1><p className="mt-2 text-sm text-muted">Введите пароль администратора из переменной окружения.</p></div>
      <label htmlFor="password" className="label">Пароль</label>
      <input id="password" type="password" autoFocus autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
      <button className="primary-button mt-5" disabled={loading}>{loading ? "Проверяем..." : "Войти"}</button>
    </form>
  );
}
