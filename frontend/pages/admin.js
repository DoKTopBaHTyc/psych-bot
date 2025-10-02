import { useEffect, useState } from "react";
import Router from "next/router";
import Header from "../components/Header";

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [newText, setNewText] = useState("");
  const [sendingTasks, setSendingTasks] = useState(false);
  const [sendResult, setSendResult] = useState(null);

  async function load() {
    const u = await fetch(process.env.NEXT_PUBLIC_API_URL + "/api/users", {
      credentials: "include",
    });
    if (u.status === 401) {
      Router.push("/login");
      return;
    }
    if (!u.ok) {
      alert("Admin access required");
      Router.push("/dashboard");
      return;
    }
    setUsers(await u.json());
    const e = await fetch(process.env.NEXT_PUBLIC_API_URL + "/api/exercises", {
      credentials: "include",
    });
    setExercises(await e.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function add() {
    await fetch(process.env.NEXT_PUBLIC_API_URL + "/api/exercises", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: newText }),
    });
    setNewText("");
    load();
  }

  async function remove(id) {
    await fetch(process.env.NEXT_PUBLIC_API_URL + "/api/exercises/" + id, {
      method: "DELETE",
      credentials: "include",
    });
    load();
  }

  async function sendTasksToAll() {
    if (!confirm('Разослать задания всем пользователям Telegram?')) return;
    
    setSendingTasks(true);
    setSendResult(null);
    
    try {
      const res = await fetch(process.env.NEXT_PUBLIC_API_URL + "/api/tasks/sendall", {
        method: "POST",
        credentials: "include",
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setSendResult({
          success: true,
          message: `Рассылка завершена! Отправлено: ${data.sent}, Ошибок: ${data.errors}, Всего пользователей: ${data.totalUsers}`
        });
      } else {
        setSendResult({
          success: false,
          message: data.error || 'Ошибка при рассылке'
        });
      }
    } catch (err) {
      setSendResult({
        success: false,
        message: 'Ошибка сети при рассылке'
      });
    } finally {
      setSendingTasks(false);
    }
  }

  return (
    <div>
      <Header />
      <div style={{ maxWidth: 900, margin: "20px auto", padding: 20 }}>
        <h1>Админ панель</h1>
        
        <section style={{ marginBottom: 30, padding: 20, background: '#f8f9fa', borderRadius: 8 }}>
          <h2>Рассылка заданий</h2>
          <p>Отправить задания всем пользователям Telegram прямо сейчас</p>
          <button 
            onClick={sendTasksToAll}
            disabled={sendingTasks}
            style={{
              background: sendingTasks ? '#95a5a6' : '#e74c3c',
              color: 'white',
              padding: '10px 20px',
              fontSize: '16px',
              fontWeight: 'bold'
            }}
          >
            {sendingTasks ? 'Отправляю...' : '📤 Разослать задания всем'}
          </button>
          
          {sendResult && (
            <div style={{
              marginTop: 15,
              padding: 10,
              borderRadius: 4,
              background: sendResult.success ? '#d4edda' : '#f8d7da',
              color: sendResult.success ? '#155724' : '#721c24',
              border: `1px solid ${sendResult.success ? '#c3e6cb' : '#f5c6cb'}`
            }}>
              {sendResult.message}
            </div>
          )}
        </section>

        <section>
          <h2>Пользователи</h2>
          <ul>
            {users.map((u) => (
              <li key={u.id}>
                {u.name} — {u.email} — {u.role}
                {u.telegram_id && <span style={{color: '#27ae60'}}> 📱 Telegram</span>}
              </li>
            ))}
          </ul>
        </section>

        <section style={{ marginTop: 20 }}>
          <h2>Упражнения</h2>
          <div>
            <input
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Текст упражнения"
            />
            <button onClick={add}>Добавить</button>
          </div>
          <ul>
            {exercises.map((e) => (
              <li key={e.id}>
                {e.text} <button onClick={() => remove(e.id)}>Удалить</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
