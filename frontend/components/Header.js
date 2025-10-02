import { useState, useEffect } from "react";
import Router from "next/router";

export default function Header() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  async function loadUser() {
    try {
      const res = await fetch(
        process.env.NEXT_PUBLIC_API_URL + "/api/users/me",
        {
          credentials: "include",
        }
      );
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
      }
    } catch (err) {
      // Пользователь не авторизован
    }
  }

  async function logout() {
    if (!confirm("Вы уверены, что хотите выйти?")) return;

    try {
      const res = await fetch(
        process.env.NEXT_PUBLIC_API_URL + "/api/auth/logout",
        {
          method: "POST",
          credentials: "include",
        }
      );

      if (res.ok) {
        setUser(null);
        Router.push("/login");
      } else {
        alert("Ошибка при выходе из системы");
      }
    } catch (err) {
      console.error("Ошибка выхода:", err);
      alert("Ошибка при выходе из системы");
    }
  }

  if (!user) return null;

  return (
    <header
      style={{
        background: "#f5f5f5",
        padding: "10px 20px",
        borderBottom: "1px solid #ddd",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "20px",
      }}
    >
      <div>
        <span style={{ marginRight: "20px" }}>
          Добро пожаловать, <strong>{user.name}</strong>
        </span>
        <span
          style={{
            background: user.role === "admin" ? "#e74c3c" : "#3498db",
            color: "white",
            padding: "2px 8px",
            borderRadius: "4px",
            fontSize: "12px",
          }}
        >
          {user.role === "admin" ? "Администратор" : "Пользователь"}
        </span>
      </div>

      <nav style={{ display: "flex", gap: "15px", alignItems: "center" }}>
        <a href="/dashboard" style={{ textDecoration: "none", color: "#333" }}>
          Личный кабинет
        </a>

        {user.role === "admin" && (
          <a href="/admin" style={{ textDecoration: "none", color: "#333" }}>
            Админ панель
          </a>
        )}

        <button
          onClick={logout}
          style={{
            background: "#e74c3c",
            color: "white",
            border: "none",
            padding: "8px 16px",
            borderRadius: "4px",
            cursor: "pointer",
            transition: "background-color 0.2s",
          }}
          onMouseEnter={(e) => (e.target.style.background = "#c0392b")}
          onMouseLeave={(e) => (e.target.style.background = "#e74c3c")}
        >
          Выйти
        </button>
      </nav>
    </header>
  );
}
