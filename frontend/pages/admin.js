import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getBackendWS } from '../lib/client-socket'
import QuestionList from '../components/QuestionList'

export default function Admin() {
  const [token, setToken] = useState(null)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setToken(localStorage.getItem('token'))
    }
  }, [])
  const [questions, setQuestions] = useState([])
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('password')
  const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
  let socket

  useEffect(() => {
    fetch(`${BACKEND}/questions`).then(r=>r.json()).then(rows=>setQuestions(rows)).catch(()=>{})

    socket = getBackendWS()
    socket.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data)
        if (msg.type === 'new_question' && msg.question) {
          setQuestions(prev => [msg.question, ...prev])
          if (token) notifyNew(msg.question)
        } else if (msg.type === 'answered' && msg.question) {
          setQuestions(prev => prev.map(p => p.id === msg.question.id ? msg.question : p))
        } else if (msg.type === 'new_answer' && msg.answer) {
          setQuestions(prev => prev.map(q => q.id === msg.answer.question_id ? { ...q, answers: [...(q.answers||[]), msg.answer] } : q))
        } else if (msg.type === 'escalated' && msg.question) {
          setQuestions(prev => prev.map(p => p.id === msg.question.id ? msg.question : p))
          if (token) notifyNew(msg.question, true)
        } else if (msg.type === 'update_question' && msg.question) {
          setQuestions(prev => prev.map(p => p.id === msg.question.id ? msg.question : p))
        } else if (msg.type === 'update_answer' && msg.answer) {
          setQuestions(prev => prev.map(q => q.id === msg.answer.question_id ? { ...q, answers: q.answers.map(a => a.id === msg.answer.id ? msg.answer : a) } : q))
        } 
      } catch(e) {}
    }

    return () => { try { socket.close() } catch(e) {} }
  }, [token])

  function notifyNew(q, isEscalated = false) {
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') {
        new Notification(isEscalated ? 'Escalated Question!' : 'New Question', { body: q.text || q.message})
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(p => { if (p === 'granted') new Notification(isEscalated ? 'Escalated Question!' : 'New Question', { body: q.text || q.message }) })
      }
    }
    try { const audio = new Audio('/ping.mp3'); audio.play().catch(()=>{}) } catch(e) {}
  }

  async function login(e) {
    e.preventDefault()
    const res = await fetch(`${BACKEND}/auth/login`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, password }) })
    if (res.ok) {
      const j = await res.json()
      localStorage.setItem('token', j.access_token) 
      setToken(j.access_token)
    } else {
      alert('Login failed')
    }
  }

  function logout() {
    localStorage.removeItem('token')
    setToken(null)
  }

  function markAnswered(id) {
  if (!token) {
    alert("You must be logged in as admin to mark answered");
    return;
  }
  fetch(`${BACKEND}/questions/${id}/answer`, {  
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  })
  .then(res => {
    if (!res.ok) throw new Error('Failed');
    return res.json();
  })
  .then(data => {
    console.log('Marked as answered:', data);
    // local optimistic update
    setQuestions(prev => prev.map(q => q.id === id ? { ...q, status: 'Answered', answered: true } : q));
  })
  .catch(err => {
    console.error('Mark answered failed:', err);
    alert('Failed to mark as answered. Are you logged in?');
  });
}

  function postAnswer(id, text) {
    if (!text || !text.trim()) return
    const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${BACKEND}/questions/${id}/answers`)
    xhr.setRequestHeader('Content-Type', 'application/json')
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.onload = () => {}
    xhr.send(JSON.stringify({ text }))
  }

  function escalate(id) {
    fetch(`${BACKEND}/questions/${id}/escalate`, { method:'POST' }).catch(()=>{})
  }

  function upvote(id) {
  console.log('Upvoting:', id);
  fetch(`${BACKEND}/answers/${id}/upvote`, { 
    method: 'POST', 
    headers: token ? { Authorization: `Bearer ${token}` } : {} 
  })
  .then(res => {
    if (!res.ok) throw new Error('Failed to upvote');
    return res.json();
  })
  .then(data => {
    console.log('Upvoted:', data);
    // Fallback: increment locally if WebSocket delays
    setQuestions(prev => prev.map(q => {
      if (q.answers) {
        return { ...q, answers: q.answers.map(a => a.id === id ? { ...a, votes: (a.votes || 0) + 1 } : a) };
      }
      return q;
    }));
  })
  .catch(err => console.error('Upvote error:', err));
}
  return (
    <div className="container">
      <div className="header"><h2>Admin Dashboard</h2></div>
      <div className="nav">
        <Link href="/">Submit</Link>
        <Link href="/live">Live</Link>
        <Link href="/forum">Forum</Link>
        <Link href="/login">Login</Link>
      </div>

      <div className="card" style={{marginBottom:12}}>
        {token ? (
          <div style={{display:'flex', alignItems:'center', gap:12}}>
            <div>Logged in as admin</div>
            <button className="button" onClick={logout}>Logout</button>
          </div>
        ) : (
          <form onSubmit={login}>
            <div style={{display:'flex', gap:8}}>
              <input className="input" value={username} onChange={e=>setUsername(e.target.value)} />
              <input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
              <button className="button" type="submit">Login</button>
            </div>
          </form>
        )}
      </div>

      <div className="card">
        <QuestionList questions={questions} onAnswer={postAnswer} onEscalate={escalate} onMarkAnswered={markAnswered} onUpvote={upvote} isAdmin={!!token} />
      </div>
    </div>
  )
}
