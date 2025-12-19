import React, { useState, useEffect } from 'react'

export default function QuestionItem({ q, onAnswer, onEscalate, onMarkAnswered, onUpvote, showAdminControls }) {
  const [answer, setAnswer] = useState('')
  const [createdAtText, setCreatedAtText] = useState(q.created_at || '')
  useEffect(() => {
    try {
      if (q.created_at) setCreatedAtText(new Date(q.created_at).toLocaleString())
    } catch (e) {
      setCreatedAtText(q.created_at || '')
    }
  }, [q.created_at])

  function initials(name) {
    try {
      if (!name) return 'Q'
      return name.split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase()
    } catch(e) { return 'Q' }
  }

  return (
    <div className={`question ${q.isNew ? 'new-item' : ''}`}>
      <div className="q-left" style={{display:'flex', gap:12}}>
        <div className="avatar small" style={{background:'#0f62fe'}}>{initials(q.author)}</div>
        <div style={{flex:1, minWidth:0}}>
          <div>{q.text}</div>
        <div className="q-meta">{createdAtText}</div>
        <div className={`status ${q.status}`}>{q.status}</div>
        <div className="answer-list">
          {(q.answers || []).map(a => (
            <div key={a.id}>
              • {a.text} <span className="q-meta">{(function(){ try { return new Date(a.created_at).toLocaleTimeString() } catch(e){ return a.created_at } })()}</span>
              <span style={{marginLeft:8}}>{a.votes || 0} votes</span>
              <button className="button secondary small" onClick={() => onUpvote(a.id)} style={{marginLeft:8}}>Upvote</button>
            </div>
          ))}
        </div>
      </div>
    </div>

      <div className="actions-col">
        <textarea className="input" placeholder="Write an answer" value={answer} onChange={e=>setAnswer(e.target.value)} />
        <div className="actions-row">
          <button className="button" onClick={() => { onAnswer(q.id, answer); setAnswer('') }}>Answer</button>
          <button className="button secondary" onClick={() => onEscalate(q.id)}>Escalate</button>
          {showAdminControls && <button className="button" onClick={() => onMarkAnswered(q.id)}>Mark Answered</button>}
        </div>
      </div>
    </div>
  )
}
