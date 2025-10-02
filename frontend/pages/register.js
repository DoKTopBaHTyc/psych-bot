import { useState } from 'react'
import Router from 'next/router'

export default function Register() {
  const [name,setName] = useState('');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [err,setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setErr('');
    const res = await fetch(process.env.NEXT_PUBLIC_API_URL + '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || 'Ошибка');
    Router.push('/login');
  }

  return (
    <div style={{maxWidth:600, margin:'40px auto', padding:20}}>
      <h1>Регистрация</h1>
      <form onSubmit={submit}>
        <div><input required placeholder="Имя" value={name} onChange={e=>setName(e.target.value)} /></div>
        <div><input required placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} /></div>
        <div><input required type="password" placeholder="Пароль" value={password} onChange={e=>setPassword(e.target.value)} /></div>
        <div><button type="submit">Зарегистрироваться</button></div>
      </form>
      {err && <p style={{color:'red'}}>{err}</p>}
    </div>
  )
}
