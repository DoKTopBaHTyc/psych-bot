import { useEffect, useState } from 'react'
import Router from 'next/router'

export default function Admin() {
  const [users,setUsers] = useState([]);
  const [exercises,setExercises] = useState([]);
  const [newText,setNewText] = useState('');

  async function load() {
    const u = await fetch(process.env.NEXT_PUBLIC_API_URL + '/api/users', { credentials: 'include' });
    if (u.status === 401) { Router.push('/login'); return; }
    if (!u.ok) { alert('Admin access required'); Router.push('/dashboard'); return; }
    setUsers(await u.json());
    const e = await fetch(process.env.NEXT_PUBLIC_API_URL + '/api/exercises', { credentials: 'include' });
    setExercises(await e.json());
  }

  useEffect(()=>{ load() }, []);

  async function add() {
    await fetch(process.env.NEXT_PUBLIC_API_URL + '/api/exercises', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: newText }),
    });
    setNewText('');
    load();
  }

  async function remove(id) {
    await fetch(process.env.NEXT_PUBLIC_API_URL + '/api/exercises/' + id, {
      method: 'DELETE', credentials: 'include'
    });
    load();
  }

  return (
    <div style={{maxWidth:900, margin:'20px auto', padding:20}}>
      <h1>Админ панель</h1>
      <section>
        <h2>Пользователи</h2>
        <ul>
          {users.map(u => <li key={u.id}>{u.name} — {u.email} — {u.role}</li>)}
        </ul>
      </section>

      <section style={{marginTop:20}}>
        <h2>Упражнения</h2>
        <div>
          <input value={newText} onChange={e=>setNewText(e.target.value)} placeholder="Текст упражнения" />
          <button onClick={add}>Добавить</button>
        </div>
        <ul>
          {exercises.map(e => (
            <li key={e.id}>{e.text} <button onClick={()=>remove(e.id)}>Удалить</button></li>
          ))}
        </ul>
      </section>
    </div>
  )
}
