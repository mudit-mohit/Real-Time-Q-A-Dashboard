import React from 'react'
import QuestionItem from './QuestionItem'

export default function QuestionList({ questions, onAnswer, onEscalate, onMarkAnswered, onUpvote, isAdmin }) {
  // Sort: escalated to top, then created_at desc
  const sorted = [...questions].sort((a,b) => {
    if (a.status === 'Escalated' && b.status !== 'Escalated') return -1
    if (b.status === 'Escalated' && a.status !== 'Escalated') return 1
    const at = a.created_at ? Date.parse(a.created_at) : 0
    const bt = b.created_at ? Date.parse(b.created_at) : 0
    return bt - at
  })
  return (
    <div>
      {sorted.length === 0 ? (
        <div className="empty-state card">
          <div style={{fontSize:16, fontWeight:600}}>No questions yet</div>
          <div className="muted" style={{marginTop:8}}>Be the first to submit a question from the Submit page.</div>
        </div>
      ) : (
        sorted.map(q => (
          <QuestionItem key={q.id} q={q} onAnswer={onAnswer} onEscalate={onEscalate} onMarkAnswered={onMarkAnswered} onUpvote={onUpvote} showAdminControls={isAdmin} />
        ))
      )}
    </div>
  )
}
