import { useState } from 'react'
import { useRouter } from 'next/router'

export default function Register(){
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()
  const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

  async function submit(e){
    e.preventDefault()
    setError('')
    console.log('register submit called', username, email)
    if(!username || !email || !password) { setError('Missing fields'); return }
    if(password !== confirm) { setError('Passwords do not match'); return }
    const res = await fetch(`${BACKEND}/auth/register`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, email, password }) })
    if (res.ok) {
      router.push('/login')
    } else {
      const txt = await res.text()
      setError(txt || 'Registration failed')
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h3>Register</h3>
        <form onSubmit={submit}>
          <div style={{marginBottom:8}}>
            <input className="input" placeholder="Username" value={username} onChange={e=>setUsername(e.target.value)} />
          </div>
          <div style={{marginBottom:8}}>
            <input className="input" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
          </div>
          <div style={{marginBottom:8}}>
            <input className="input" type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} />
          </div>
          <div style={{marginBottom:8}}>
            <input className="input" type="password" placeholder="Confirm password" value={confirm} onChange={e=>setConfirm(e.target.value)} />
          </div>
          {error && <div className="notice">{error}</div>}
          <div style={{marginTop:8}}>
            <button className="button" type="button" onClick={submit}>Register</button>
          </div>
        </form>
        <div style={{marginTop:12}}>
          <span>Already have an account? </span>
          <a href="/login" style={{color:'#0f62fe', fontWeight:600}}>Login</a>
        </div>
      </div>
    </div>
  )
}
