import { useState } from 'react'
import Link from 'next/link'

export default function Home() {
  const [text, setText] = useState('')
  const [author, setAuthor] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

  function validateAndSubmit(e) {
  e.preventDefault()
  setError('')
  setSuccess('')
  
  if (!text || !text.trim()) {
    setError('Question cannot be blank')
    return
  }

  setIsSubmitting(true)
  const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
  const submit = new XMLHttpRequest()
  submit.open('POST', `${BACKEND}/questions`)
  submit.setRequestHeader('Content-Type', 'application/json')
  
  try {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (token) submit.setRequestHeader('Authorization', `Bearer ${token}`)
  } catch(e) {}

  submit.onreadystatechange = () => {
    if (submit.readyState !== 4) return
    
    if (submit.status >= 200 && submit.status < 300) {
      setSuccess('Question submitted successfully!')
      setText('')
      setAuthor('')
    } else {
      try {
        const j = JSON.parse(submit.responseText)
        setError(j.detail || j.error || 'Failed to submit')
      } catch (e) {
        setError('Failed to submit question')
      }
    }
    setIsSubmitting(false)
  }
  
  submit.onerror = () => {
    setError('Network error - could not reach server')
    setIsSubmitting(false)
  }
  
  submit.send(JSON.stringify({ 
    message: text.trim(),
    author: author.trim() || 'Anonymous'
  }))
}

  return (
    <div className="container">
      <div className="header">
        <h2>Submit a Question</h2>
      </div>
      <div className="nav">
        <Link href="/live">Live Dashboard</Link>
        <Link href="/forum">Forum</Link>
        <Link href="/admin">Admin</Link>
        <Link href="/login">Login</Link>
        <Link href="/register">Register</Link>
      </div>
      <div className="card">
        <form onSubmit={validateAndSubmit}>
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
              rows={4} 
              value={text} 
              onChange={e=>setText(e.target.value)} 
              placeholder="Type your question here"
              disabled={isSubmitting}
            />
          </div>
          {error && <div className="notice" style={{marginBottom:8}}>{error}</div>}
          {success && <div style={{color:'#10b981', marginBottom:8, fontWeight:600}}>{success}</div>}
          <div style={{marginTop:8}}>
            <button 
              className="button" 
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}