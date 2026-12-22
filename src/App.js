import { useState, useEffect, useRef, useCallback } from 'react';

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('movies');

  if (!user) {
    return <LoginPage onLogin={(u) => setUser(u)} />;
  }

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <h1 style={styles.brand}>Movies & Todo App</h1>
          <nav style={styles.nav}>
            <button
              style={{
                ...styles.navBtn,
                ...(page === 'movies' ? styles.navBtnActive : {}),
              }}
              onClick={() => setPage('movies')}
            >
              Films
            </button>
            <button
              style={{
                ...styles.navBtn,
                ...(page === 'todo' ? styles.navBtnActive : {}),
              }}
              onClick={() => setPage('todo')}
            >
              Todo List
            </button>
          </nav>
        </div>
        <div style={styles.headerRight}>
          <span style={styles.userBadge}>👤 {user.username}</span>
          <button style={styles.logoutBtn} onClick={() => setUser(null)}>
            Déconnexion
          </button>
        </div>
      </header>

      <main style={styles.main}>
        {page === 'movies' ? <MoviesPage /> : <TodoPage />}
      </main>
    </div>
  );
}

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Veuillez entrer une adresse email valide.');
      return;
    }
    if (password.length < 4) {
      setError('Le mot de passe doit contenir au moins 4 caractères.');
      return;
    }
    setError('');
    onLogin({ username: username.trim(), email: email.trim() });
  };

  return (
    <div style={styles.loginContainer}>
      <form style={styles.loginCard} onSubmit={handleSubmit}>
        <h2 style={styles.loginTitle}>Connexion</h2>
        <p style={styles.loginSubtitle}>Accédez à vos films et vos tâches</p>

        {error && <div style={styles.errorBox}>{error}</div>}

        <div style={styles.inputGroup}>
          <label style={styles.label}>Nom d'utilisateur</label>
          <input
            type="text"
            placeholder="Ex: Hamza"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={styles.input}
          />
        </div>

        <div style={styles.inputGroup}>
          <label style={styles.label}>Email</label>
          <input
            type="email"
            placeholder="hamza@exemple.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={styles.input}
          />
        </div>

        <div style={styles.inputGroup}>
          <label style={styles.label}>Mot de passe</label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
          />
        </div>

        <button type="submit" style={styles.loginBtn}>
          Se connecter
        </button>
      </form>
    </div>
  );
}

function MoviesPage() {
  const [shows, setShows] = useState([]);
  const [apiPage, setApiPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selected, setSelected] = useState(null);
  const observer = useRef();

  const lastRef = useCallback(
    (node) => {
      if (loading) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setApiPage((prev) => prev + 1);
        }
      });
      if (node) observer.current.observe(node);
    },
    [loading, hasMore]
  );

  useEffect(() => {
    const fetchShows = async () => {
      setLoading(true);
      try {
        const res = await fetch(`https://api.tvmaze.com/shows?page=${apiPage}`);
        if (!res.ok) {
          setHasMore(false);
          return;
        }
        const data = await res.json();
        if (!data || data.length === 0) {
          setHasMore(false);
          return;
        }
        setShows((prev) => {
          const ids = new Set(prev.map((item) => item.id));
          const unique = data.filter((item) => !ids.has(item.id));
          return [...prev, ...unique];
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchShows();
  }, [apiPage]);

  const stripHtml = (html) => {
    if (!html) return 'Aucune description disponible.';
    return html.replace(/<[^>]+>/g, '');
  };

  return (
    <div>
      <div style={styles.grid}>
        {shows.map((show, index) => {
          const isLast = shows.length === index + 1;
          return (
            <div
              key={show.id}
              ref={isLast ? lastRef : null}
              style={styles.card}
              onClick={() => setSelected(show)}
            >
              <img
                src={
                  show.image?.medium ||
                  'https://via.placeholder.com/210x295?text=No+Image'
                }
                alt={show.name}
                style={styles.poster}
              />
              <div style={styles.cardInfo}>
                <h3 style={styles.movieTitle}>{show.name}</h3>
                <div style={styles.meta}>
                  <span>{show.premiered?.split('-')[0] || 'N/A'}</span>
                  <span style={styles.rating}>
                    ★ {show.rating?.average || 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {loading && <div style={styles.loader}>Chargement des films...</div>}

      {selected && (
        <div style={styles.modalOverlay} onClick={() => setSelected(null)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <button style={styles.closeBtn} onClick={() => setSelected(null)}>
              ✕
            </button>
            <img
              src={
                selected.image?.original ||
                selected.image?.medium ||
                'https://via.placeholder.com/300x450?text=No+Image'
              }
              alt={selected.name}
              style={styles.modalPoster}
            />
            <div style={styles.modalContent}>
              <h2 style={styles.modalTitle}>{selected.name}</h2>
              <p style={styles.modalMeta}>
                {selected.genres?.join(', ') || 'Genre inconnu'} • ★{' '}
                {selected.rating?.average || 'N/A'}/10
              </p>
              <p style={styles.modalOverview}>{stripHtml(selected.summary)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TodoPage() {
  const [tasks, setTasks] = useState([
    { id: 1, text: 'Regarder un film ce soir', done: false },
    { id: 2, text: 'Terminer le projet React', done: true },
  ]);
  const [input, setInput] = useState('');

  const addTask = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setTasks((prev) => [
      { id: Date.now(), text: input.trim(), done: false },
      ...prev,
    ]);
    setInput('');
  };

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div style={styles.todoContainer}>
      <h2 style={styles.todoHeading}>Mes Tâches</h2>
      <form style={styles.todoForm} onSubmit={addTask}>
        <input
          type="text"
          placeholder="Ajouter une nouvelle tâche..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={styles.todoInput}
        />
        <button type="submit" style={styles.todoAddBtn}>
          Ajouter
        </button>
      </form>

      <div style={styles.todoList}>
        {tasks.map((task) => (
          <div key={task.id} style={styles.todoItem}>
            <div
              style={styles.todoTextWrap}
              onClick={() => toggleTask(task.id)}
            >
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => {}}
                style={styles.checkbox}
              />
              <span
                style={{
                  ...styles.todoText,
                  textDecoration: task.done ? 'line-through' : 'none',
                  color: task.done ? '#64748b' : '#f8fafc',
                }}
              >
                {task.text}
              </span>
            </div>
            <button
              style={styles.deleteBtn}
              onClick={() => deleteTask(task.id)}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  app: {
    minHeight: '100vh',
    backgroundColor: '#0f172a',
    color: '#f8fafc',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    padding: '16px 32px',
    borderBottom: '1px solid #1e293b',
    position: 'sticky',
    top: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    backdropFilter: 'blur(8px)',
    zIndex: 10,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '24px',
  },
  brand: {
    margin: 0,
    fontSize: '20px',
    fontWeight: '700',
    color: '#38bdf8',
  },
  nav: {
    display: 'flex',
    gap: '8px',
  },
  navBtn: {
    padding: '8px 16px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#94a3b8',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
  },
  navBtnActive: {
    backgroundColor: '#1e293b',
    color: '#38bdf8',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  userBadge: {
    fontSize: '14px',
    color: '#e2e8f0',
    fontWeight: '500',
  },
  logoutBtn: {
    padding: '8px 14px',
    borderRadius: '8px',
    border: '1px solid #334155',
    backgroundColor: 'transparent',
    color: '#f87171',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
  },
  main: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '28px 32px',
  },
  loginContainer: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    padding: '20px',
  },
  loginCard: {
    width: '100%',
    maxWidth: '400px',
    backgroundColor: '#1e293b',
    borderRadius: '16px',
    padding: '32px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
    color: '#f8fafc',
  },
  loginTitle: {
    margin: '0 0 6px 0',
    fontSize: '26px',
    color: '#38bdf8',
    textAlign: 'center',
  },
  loginSubtitle: {
    margin: '0 0 24px 0',
    fontSize: '14px',
    color: '#94a3b8',
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    color: '#fca5a5',
    border: '1px solid #ef4444',
    borderRadius: '8px',
    padding: '10px 12px',
    marginBottom: '16px',
    fontSize: '13px',
  },
  inputGroup: {
    marginBottom: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '13px',
    color: '#cbd5e1',
    fontWeight: '500',
  },
  input: {
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid #334155',
    backgroundColor: '#0f172a',
    color: '#f8fafc',
    fontSize: '14px',
    outline: 'none',
  },
  loginBtn: {
    width: '100%',
    padding: '12px',
    marginTop: '8px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#38bdf8',
    color: '#0f172a',
    fontSize: '15px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '24px',
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: '12px',
    overflow: 'hidden',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
  },
  poster: {
    width: '100%',
    aspectRatio: '2 / 3',
    objectFit: 'cover',
  },
  cardInfo: {
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  movieTitle: {
    margin: 0,
    fontSize: '15px',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  meta: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '13px',
    color: '#94a3b8',
  },
  rating: {
    color: '#fbbf24',
    fontWeight: '600',
  },
  loader: {
    textAlign: 'center',
    padding: '24px',
    fontSize: '15px',
    color: '#94a3b8',
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    zIndex: 50,
  },
  modal: {
    backgroundColor: '#1e293b',
    borderRadius: '16px',
    maxWidth: '750px',
    width: '100%',
    display: 'flex',
    overflow: 'hidden',
    position: 'relative',
    flexWrap: 'wrap',
  },
  closeBtn: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    color: '#f8fafc',
    border: 'none',
    borderRadius: '50%',
    width: '32px',
    height: '32px',
    cursor: 'pointer',
    fontSize: '15px',
  },
  modalPoster: {
    width: '260px',
    objectFit: 'cover',
  },
  modalContent: {
    padding: '24px',
    flex: 1,
    minWidth: '250px',
  },
  modalTitle: {
    margin: '0 0 8px 0',
    fontSize: '24px',
  },
  modalMeta: {
    margin: '0 0 16px 0',
    color: '#fbbf24',
    fontSize: '14px',
    fontWeight: '600',
  },
  modalOverview: {
    margin: 0,
    lineHeight: '1.6',
    color: '#cbd5e1',
    fontSize: '15px',
  },
  todoContainer: {
    maxWidth: '600px',
    margin: '0 auto',
  },
  todoHeading: {
    marginTop: 0,
    fontSize: '22px',
    color: '#38bdf8',
  },
  todoForm: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
  },
  todoInput: {
    flex: 1,
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid #334155',
    backgroundColor: '#1e293b',
    color: '#f8fafc',
    fontSize: '14px',
    outline: 'none',
  },
  todoAddBtn: {
    padding: '12px 20px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#38bdf8',
    color: '#0f172a',
    fontWeight: '700',
    cursor: 'pointer',
  },
  todoList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  todoItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: '14px 16px',
    borderRadius: '10px',
  },
  todoTextWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
    flex: 1,
  },
  checkbox: {
    width: '18px',
    height: '18px',
    cursor: 'pointer',
  },
  todoText: {
    fontSize: '15px',
  },
  deleteBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#f87171',
    cursor: 'pointer',
    fontSize: '16px',
  },
};
