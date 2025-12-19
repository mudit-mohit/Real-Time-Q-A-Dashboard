import { useEffect, useState } from 'react'
import Link from 'next/link'
import QuestionList from '../components/QuestionList'
import { getBackendWS } from '../lib/client-socket'

export default function Forum(){
  const [questions, setQuestions] = useState([])
  const [text, setText] = useState('')
  const [author, setAuthor] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

  useEffect(() => {
  loadQuestions(); 

  const socket = getBackendWS();
  socket.onopen = () => console.log('Forum WebSocket connected');

  socket.onmessage = (ev) => {
    try {
      const msg = JSON.parse(ev.data);

      if (msg.type === 'new_question' && msg.question) {
        setQuestions(prev => [msg.question, ...prev]);
      } 
      else if (msg.type === 'answered' && msg.question) {
        setQuestions(prev => prev.map(q => q.id === msg.question.id ? msg.question : q));
      } 
      else if (msg.type === 'new_answer' && msg.answer) {
        setQuestions(prev => prev.map(q => 
          q.id === msg.answer.question_id 
            ? { ...q, answers: [...(q.answers || []), msg.answer] }
            : q
        ));
      } 
      else if (msg.type === 'escalated' && msg.question) {
        setQuestions(prev => prev.map(q => q.id === msg.question.id ? msg.question : q));
      } 
      else if (msg.type === 'update_question' && msg.question) {
        setQuestions(prev => prev.map(q => q.id === msg.question.id ? msg.question : q));
      } 
      else if (msg.type === 'update_answer' && msg.answer) {
        // THIS IS THE KEY FIX: Properly update only the specific answer's votes
        setQuestions(prev => prev.map(q => 
          q.id === msg.answer.question_id 
            ? {
                ...q,
                answers: q.answers.map(a => 
                  a.id === msg.answer.id ? msg.answer : a
                )
              }
            : q
        ));
      }
    } catch (e) {
      console.error('WebSocket message parse error:', e);
    }
  };

  socket.onerror = (err) => console.error('Forum WS error:', err);
  socket.onclose = () => console.log('Forum WS closed');

  return () => {
    try { socket.close(); } catch (e) {}
  };
}, []);

  function loadQuestions() {
    fetch(`${BACKEND}/forum`)
      .then(r=>r.json())
      .then(setQuestions)
      .catch(err => {
        console.error('Failed to load questions:', err)
      })
  }

  function submit(e){
    e.preventDefault()
    setError('')
    
    if(!text || !text.trim()){ 
      setError('Question cannot be blank')
      return 
    }
    
    setIsSubmitting(true)
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${BACKEND}/questions`)
    xhr.setRequestHeader('Content-Type', 'application/json')
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    
    xhr.onreadystatechange = () => {
      if (xhr.readyState !== 4) return
      
      if (xhr.status >= 200 && xhr.status < 300){
        setText('')
        setAuthor('')
        loadQuestions()
      } else {
        try {
          const j = JSON.parse(xhr.responseText)
          setError(j.detail || j.error || 'Failed to submit')
        } catch(e) {
          setError('Failed to submit')
        }
      }
      setIsSubmitting(false)
    }
    
    xhr.onerror = () => {
      setError('Network error')
      setIsSubmitting(false)
    }
    
    xhr.send(JSON.stringify({ 
      message: text.trim(),
      author: author.trim() || 'Anonymous'
    }))
  }

  function postAnswer(id, answerText) {
    if (!answerText || !answerText.trim()) return
    
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${BACKEND}/questions/${id}/answers`)
    xhr.setRequestHeader('Content-Type', 'application/json')
    xhr.onload = () => {
      if (xhr.status === 200) {
        loadQuestions()
      }
    }
    xhr.send(JSON.stringify({ 
      text: answerText.trim(),
      author: 'Anonymous' 
    }))
  }

  function upvote(id) {
  const token = localStorage.getItem('token');

  // Optimistic update: immediately +1 locally
  setQuestions(prev => prev.map(q => ({
    ...q,
    answers: q.answers?.map(a => 
      a.id === id ? { ...a, votes: (a.votes || 0) + 1 } : a
    ) || []
  })));

  fetch(`${BACKEND}/answers/${id}/upvote`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  })
  .then(res => {
    if (!res.ok) {
      // If failed, revert optimistic update
      setQuestions(prev => prev.map(q => ({
        ...q,
        answers: q.answers?.map(a => 
          a.id === id ? { ...a, votes: Math.max(0, (a.votes || 0) - 1) } : a
        ) || []
      })));
      throw new Error('Upvote failed');
    }
    return res.json();
  })
  .then(data => {
    console.log('Upvote success:', data);
    // WebSocket will send update_answer, which will confirm the correct count
  })
  .catch(err => {
    console.error('Upvote error:', err);
    alert('Failed to upvote');
  });
}

  function escalate(id) {
    fetch(`${BACKEND}/questions/${id}/escalate`, { method:'POST' })
      .then(() => loadQuestions())
      .catch(()=>{})
  }

  return (
    <div className="container">
      <div className="header">
        <h2>Forum</h2>
      </div>
      <div className="nav">
        <Link href="/">Submit</Link>
        <Link href="/live">Live</Link>
        <Link href="/admin">Admin</Link>
        <Link href="/login">Login</Link>
      </div>
      <div className="card">
        <h3 style={{marginTop:0, marginBottom:16}}>Ask a Question</h3>
        <form onSubmit={submit}>
          <div style={{marginBottom:12}}>
            <input 
              className="input" 
              placeholder="Your name (optional)" 
              value={author} 
              onChange={e=>setAuthor(e.target.value)}
              disabled={isSubmitting}
            />
          </div>
          <div style={{marginBottom:12}}>
            <textarea 
              className="input" 
              rows={3} 
              value={text} 
              onChange={e=>setText(e.target.value)} 
              placeholder="Ask something to the community"
              disabled={isSubmitting}
            />
          </div>
          {error && <div className="notice" style={{marginBottom:8}}>{error}</div>}
          <div style={{marginTop:8}}>
            <button 
              className="button" 
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Posting...' : 'Post Question'}
            </button>
          </div>
        </form>
      </div>
      
      <div className="card" style={{marginTop:24}}>
        <h3 style={{marginTop:0, marginBottom:16}}>All Questions</h3>
        <QuestionList 
          questions={questions} 
          onAnswer={postAnswer}
          onEscalate={escalate}
          onMarkAnswered={() => {}}
          onUpvote={upvote}
          isAdmin={false}
        />
      </div>
    </div>
  )
}