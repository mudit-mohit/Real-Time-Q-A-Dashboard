import { useState } from 'react'
import { useRouter } from 'next/router'

export default function Login(){
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()
  const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

  async function submit(e){
    e.preventDefault()
    setError('')
    console.log('login submit called', identifier)
    if(!identifier || !password) { setError('Missing fields'); return }
    const res = await fetch(`${BACKEND}/auth/login`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username: identifier, password }) })
    if (res.ok) {
      const j = await res.json()
      localStorage.setItem('token', j.access_token)
      router.push('/forum')
    } else {
      const txt = await res.text()
      setError(txt || 'Login failed')
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h3>Login</h3>
        <form onSubmit={submit}>
          <div style={{marginBottom:8}}>
            <input className="input" placeholder="Username or email" value={identifier} onChange={e=>setIdentifier(e.target.value)} />
          </div>
          <div style={{marginBottom:8}}>
            <input className="input" type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} />
          </div>
          {error && <div className="notice">{error}</div>}
          <div style={{marginTop:8}}>
            <button className="button" type="button" onClick={submit}>Login</button>
          </div>
        </form>
        <div style={{marginTop:12}}>
          <span>Don't have an account? </span>
          <a href="/register" style={{color:'#0f62fe', fontWeight:600}}>Register</a>
        </div>
      </div>
    </div>
  )
}
