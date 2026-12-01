import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";

export default function Login() {
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(await signIn(username, password));
    setBusy(false);
  };

  return (
    <main className="login">
      <div className="login-head">
        <img className="app-icon" src="icons/icon-192.png" alt="" width={88} height={88} />
        <h1>Game-Test</h1>
        <p>Zugangsdaten erhältst du vom Admin.</p>
      </div>
      <form className="card" onSubmit={onSubmit}>
        <label>
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
          />
        </label>
        <label>
          Passwort
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="big" disabled={busy}>{busy ? "…" : "Einloggen"}</button>
      </form>
    </main>
  );
}
