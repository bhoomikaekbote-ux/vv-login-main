import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PublicUser } from "../../shared/types";
import { postApi, responseMessage } from "./api";

type AuthMode = "login" | "signup";
type Message = { text: string; kind: "success" | "error" } | null;

function readSavedUser(): PublicUser | null {
  try {
    const saved = localStorage.getItem("vvUser");
    if (!saved) return null;

    const value: unknown = JSON.parse(saved);
    if (
      typeof value === "object" &&
      value !== null &&
      "id" in value &&
      "name" in value &&
      "email" in value &&
      "dept" in value &&
      typeof value.id === "string" &&
      typeof value.name === "string" &&
      typeof value.email === "string" &&
      typeof value.dept === "string"
    ) {
      return value as PublicUser;
    }
  } catch {
    localStorage.removeItem("vvUser");
  }
  return null;
}

export default function App() {
  const [user, setUser] = useState<PublicUser | null>(readSavedUser);
  const dashboardPath = window.location.pathname.replace(/\/+$/, "") === "/dashboard";

  useEffect(() => {
    if (dashboardPath && !user) {
      window.location.replace("/");
    }
  }, [dashboardPath, user]);

  if (dashboardPath && user) {
    return <Dashboard user={user} onUserChange={setUser} />;
  }
  return <AuthForms onLogin={setUser} />;
}

function AuthForms({ onLogin }: { onLogin: (user: PublicUser) => void }) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [message, setMessage] = useState<Message>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setMessage(null);

    try {
      const { response, data } = await postApi("/api/login", {
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
      });

      if (!response.ok || !data?.user) {
        setMessage({ text: responseMessage(data, response), kind: "error" });
        return;
      }

      localStorage.setItem("vvUser", JSON.stringify(data.user));
      onLogin(data.user);
      window.location.assign("/dashboard");
    } catch {
      setMessage({ text: "Cannot reach the server. Is it running?", kind: "error" });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setIsSubmitting(true);
    setMessage(null);

    try {
      const { response, data } = await postApi("/api/signup", {
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        dept: String(form.get("dept") ?? ""),
        password: String(form.get("password") ?? ""),
      });

      setMessage({
        text: responseMessage(data, response),
        kind: response.ok ? "success" : "error",
      });
      if (response.ok) {
        formElement.reset();
        window.setTimeout(() => {
          setMode("login");
          setMessage({ text: "Account created. Please login.", kind: "success" });
        }, 1500);
      }
    } catch {
      setMessage({ text: "Cannot reach the server. Is it running?", kind: "error" });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="card">
      <h1>VV Login</h1>
      <div className="tabs" role="tablist" aria-label="Account access">
        <button
          className={`tab${mode === "login" ? " active" : ""}`}
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => {
            setMode("login");
            setMessage(null);
          }}
        >
          Login
        </button>
        <button
          className={`tab${mode === "signup" ? " active" : ""}`}
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          onClick={() => {
            setMode("signup");
            setMessage(null);
          }}
        >
          Sign Up
        </button>
      </div>

      {mode === "login" ? (
        <form onSubmit={submitLogin}>
          <label htmlFor="loginEmail">Email</label>
          <input id="loginEmail" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
          <label htmlFor="loginPassword">Password</label>
          <input id="loginPassword" name="password" type="password" placeholder="Your password" autoComplete="current-password" required />
          <button className="btn" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Logging in..." : "Login"}
          </button>
        </form>
      ) : (
        <form onSubmit={submitSignup}>
          <label htmlFor="signupName">Full Name</label>
          <input id="signupName" name="name" type="text" placeholder="Your name" autoComplete="name" required />
          <label htmlFor="signupEmail">Email</label>
          <input id="signupEmail" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
          <label htmlFor="signupDept">Dept</label>
          <input id="signupDept" name="dept" type="text" placeholder="e.g. CSE" required />
          <label htmlFor="signupPassword">Password</label>
          <input id="signupPassword" name="password" type="password" placeholder="At least 6 characters" minLength={6} autoComplete="new-password" required />
          <button className="btn" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : "Create Account"}
          </button>
        </form>
      )}
      <p className={message ? `form-message ${message.kind}` : "form-message"} role="status" aria-live="polite">
        {message?.text ?? ""}
      </p>
    </main>
  );
}

function Dashboard({
  user,
  onUserChange,
}: {
  user: PublicUser;
  onUserChange: (user: PublicUser | null) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editMessage, setEditMessage] = useState<Message>(null);
  const [deleteMessage, setDeleteMessage] = useState<Message>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnOutsideClick(event: MouseEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("click", closeOnOutsideClick);
    return () => document.removeEventListener("click", closeOnOutsideClick);
  }, [menuOpen]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setEditMessage(null);
    try {
      const { response, data } = await postApi("/api/profile/edit", {
        currentEmail: user.email,
        password: String(form.get("password") ?? ""),
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        dept: String(form.get("dept") ?? ""),
      });

      if (!response.ok || !data?.user) {
        setEditMessage({ text: responseMessage(data, response), kind: "error" });
        return;
      }
      localStorage.setItem("vvUser", JSON.stringify(data.user));
      onUserChange(data.user);
      setEditMessage({ text: data.message, kind: "success" });
    } catch {
      setEditMessage({ text: "Cannot reach the server. Is it running?", kind: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setConfirmingDelete(true);
    setDeleteMessage(null);
    try {
      const { response, data } = await postApi("/api/account/delete", {
        email: user.email,
        password: String(form.get("password") ?? ""),
      });
      if (!response.ok) {
        setDeleteMessage({ text: responseMessage(data, response), kind: "error" });
        return;
      }
      localStorage.removeItem("vvUser");
      onUserChange(null);
      window.location.assign("/");
    } catch {
      setDeleteMessage({ text: "Cannot reach the server. Is it running?", kind: "error" });
    } finally {
      setConfirmingDelete(false);
    }
  }

  function logout() {
    localStorage.removeItem("vvUser");
    onUserChange(null);
    window.location.assign("/");
  }

  return (
    <main className="card">
      <header className="dashboard-header">
        <h1>Dashboard</h1>
        <div className="account-menu-container" ref={menuRef}>
          <button
            className="menu-icon-btn"
            type="button"
            aria-label="Account options"
            aria-haspopup="true"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="5" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="12" cy="19" r="1.8" />
            </svg>
          </button>
          {menuOpen && (
            <div className="account-menu" role="menu">
              <button
                className="menu-item"
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setEditing(true);
                }}
              >
                Edit profile
              </button>
              <button className="menu-item" type="button" role="menuitem" onClick={logout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <p className="welcome">Hello, <strong>{user.name}</strong> 👋</p>
      <p>You are logged in as <span>{user.email}</span></p>
      <p>Dept: <strong>{user.dept || "Not set"}</strong></p>

      {editing && (
        <form
          key={JSON.stringify(user)}
          className="profile-form"
          onSubmit={saveProfile}
          onReset={() => {
            setEditing(false);
            setEditMessage(null);
          }}
        >
          <h2>Edit profile</h2>
          <label htmlFor="editName">Full name</label>
          <input id="editName" name="name" type="text" autoComplete="name" defaultValue={user.name} required />
          <label htmlFor="editEmail">Email</label>
          <input id="editEmail" name="email" type="email" autoComplete="email" defaultValue={user.email} required />
          <label htmlFor="editDept">Department</label>
          <input id="editDept" name="dept" type="text" defaultValue={user.dept} required />
          <label htmlFor="editPassword">Current password</label>
          <input id="editPassword" name="password" type="password" autoComplete="current-password" required />
          <p className={editMessage ? `form-message ${editMessage.kind}` : "form-message"} role="status">
            {editMessage?.text ?? ""}
          </p>
          <button className="btn" type="submit" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button>
          <button className="btn cancel-btn" type="reset">Cancel</button>
        </form>
      )}

      {!deleting ? (
        <button className="btn danger-btn" type="button" onClick={() => setDeleting(true)}>
          Delete account
        </button>
      ) : (
        <form className="delete-form" onSubmit={deleteAccount}>
          <p className="delete-warning">This permanently deletes your account. Enter your password to confirm.</p>
          <label htmlFor="deletePassword">Password</label>
          <input id="deletePassword" name="password" type="password" autoComplete="current-password" required autoFocus />
          <p className={deleteMessage ? `form-message ${deleteMessage.kind}` : "form-message"} role="status">
            {deleteMessage?.text ?? ""}
          </p>
          <button className="btn danger-btn" type="submit" disabled={confirmingDelete}>
            {confirmingDelete ? "Deleting..." : "Permanently delete account"}
          </button>
          <button
            className="btn cancel-btn"
            type="button"
            onClick={() => {
              setDeleting(false);
              setDeleteMessage(null);
            }}
          >
            Cancel
          </button>
        </form>
      )}
    </main>
  );
}
