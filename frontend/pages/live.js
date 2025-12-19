import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getBackendWS } from '../lib/client-socket'
import QuestionList from '../components/QuestionList'

export default function Live() {
  const [questions, setQuestions] = useState([])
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
        } else if (msg.type === 'answered' && msg.question) {
          setQuestions(prev => prev.map(p => p.id === msg.question.id ? msg.question : p))
        } else if (msg.type === 'new_answer' && msg.answer) {
          setQuestions(prev => prev.map(q => q.id === msg.answer.question_id ? { ...q, answers: [...(q.answers||[]), msg.answer] } : q))
        } else if (msg.type === 'escalated' && msg.question) {
          setQuestions(prev => prev.map(p => p.id === msg.question.id ? msg.question : p))
        } else if (msg.type === 'update_question' && msg.question) {
          setQuestions(prev => prev.map(p => p.id === msg.question.id ? msg.question : p))
        } else if (msg.type === 'update_answer' && msg.answer) {
          setQuestions(prev => prev.map(q => q.id === msg.answer.question_id ? { ...q, answers: q.answers.map(a => a.id === msg.answer.id ? msg.answer : a) } : q))
        } 
      } catch(e) {}
    }

    socket.onopen = () => {}
    socket.onerror = () => {}

    return () => {
      try { socket.close() } catch(e) {}
    }
  }, [])

  // Add onUpvote like in admin.js
  function upvote(id) {
  console.log('Upvoting:', id);
  const token = localStorage.getItem('token');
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
    setQuestions(prev => prev.map(q => {
      if (q.answers) {
        return { ...q, answers: q.answers.map(a => a.id === id ? { ...a, votes: (a.votes || 0) + 1 } : a) };
      }
      return q;
    }));
  })
  .catch(err => console.error('Upvote error:', err));
}

  function postAnswer(id, text) {
    if (!text || !text.trim()) return
    // use XMLHttpRequest for compatibility
    const xhr = new XMLHttpRequest()
    const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
    xhr.open('POST', `${BACKEND}/questions/${id}/answers`)
    xhr.setRequestHeader('Content-Type', 'application/json')
    xhr.onload = () => {
      if (xhr.status !== 200) console.error('answer failed')
    }
    xhr.send(JSON.stringify({ text }))
  }

  function escalate(id) {
    const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
    fetch(`${BACKEND}/questions/${id}/escalate`, { method:'POST' }).catch(()=>{})
  }

  function markAnswered(id) {
    // guests cannot mark answered; admin UI has control
    // call backend endpoint to mark answered
    fetch(`${BACKEND}/questions/${id}/mark_answered`, { method: 'POST' }).catch(()=>{})
  }

  return (
    <div className="container">
      <div className="header"><h2>Live Q&A</h2></div>
      <div className="nav">
        <Link href="/">Submit</Link>
        <Link href="/forum">Forum</Link>
        <Link href="/admin">Admin</Link>
        <Link href="/login">Login</Link>
      </div>
      <div className="card">
        <QuestionList questions={questions} onAnswer={postAnswer} onEscalate={escalate} onMarkAnswered={markAnswered} onUpvote={upvote} isAdmin={false} />
      </div>
    </div>
  )
}
