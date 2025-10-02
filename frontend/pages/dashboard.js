import { useEffect, useState } from "react";
import Router from "next/router";
import Header from "../components/Header";

export default function Dashboard() {
  const [today, setToday] = useState(null);
  const [history, setHistory] = useState([]);
  const [err, setErr] = useState("");

  async function load() {
    const res = await fetch(
      process.env.NEXT_PUBLIC_API_URL + "/api/tasks/today",
      { credentials: "include" }
    );
    if (res.status === 401) {
      Router.push("/login");
      return;
    }
    const data = await res.json();
    setToday(data.today);
    const h = await fetch(
      process.env.NEXT_PUBLIC_API_URL + "/api/tasks/history",
      { credentials: "include" }
    );
    if (h.ok) setHistory(await h.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function complete(id) {
    const res = await fetch(
      process.env.NEXT_PUBLIC_API_URL + "/api/tasks/complete/" + id,
      { method: "POST", credentials: "include" }
    );
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Ошибка");
      return;
    }
    load();
  }

  async function getNewTask() {
    const res = await fetch(
      process.env.NEXT_PUBLIC_API_URL + "/api/tasks/create",
      { method: "POST", credentials: "include" }
    );
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Ошибка при создании задания");
      return;
    }
    load();
  }

  return (
    <div>
      <Header />
      <div style={{ maxWidth: 900, margin: "20px auto", padding: 20 }}>
        <h1>Личный кабинет</h1>
        <section>
          <h2>Текущее задание</h2>
          {today ? (
            <div style={{ border: "1px solid #ddd", padding: 12 }}>
              <p>{today.text}</p>
              <small>ID: {today.id}</small>
              <div style={{ marginTop: 8 }}>
                {today.status === "pending" ? (
                  <button onClick={() => complete(today.id)}>Выполнить</button>
                ) : (
                  <span>Выполнено ✅</span>
                )}
              </div>
            </div>
          ) : (
            <div>
              <p>
                Задание на сегодня отсутствует — бот выдаёт задания ежедневно в
                09:00.
              </p>
              <button
                onClick={getNewTask}
                style={{
                  background: "#27ae60",
                  color: "white",
                  padding: "10px 20px",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "16px",
                  marginTop: "10px",
                }}
              >
                🎯 Получить задание сейчас
              </button>
            </div>
          )}
        </section>

        <section style={{ marginTop: 20 }}>
          <h2>История</h2>
          <ul>
            {history.map((t) => (
              <li key={t.id} style={{ marginBottom: 8 }}>
                <strong>{t.date_sent}</strong> — {t.text} — {t.status}
              </li>
            ))}
          </ul>
        </section>
        {err && <p style={{ color: "red" }}>{err}</p>}
      </div>
    </div>
  );
}
