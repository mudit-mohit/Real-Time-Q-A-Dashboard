import React from 'react'

export default function Logo({ className, size = 28 }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <defs>
        <linearGradient id="g1" x1="0" x2="1">
          <stop offset="0%" stopColor="#0f62fe" />
          <stop offset="100%" stopColor="#5cc1ff" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="5" fill="url(#g1)" />
      <path d="M12 7.5a.75.75 0 0 0-.75.75v1.5a.75.75 0 0 0 1.5 0V9a.75.75 0 0 0-.75-.75zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" fill="#fff" opacity="0.95" />
      <path d="M8.8 10.5a3.2 3.2 0 1 1 6.4 0c0 1.85-1.45 2.6-2.2 3.08-.5.3-.9.5-1.2.82l-.2.22-.1.14a.5.5 0 0 1-.85-.5l.02-.05.07-.12.14-.2c.2-.25.5-.47.92-.78.6-.43 1.07-.83 1.07-1.9 0-.72-.36-1.7-1.8-1.7s-1.8 1-1.8 1.7c0 .35-.06.55-.24.7-.1.08-.33.18-.6.33-.5.27-1.2.6-1.2 1.3a.5.5 0 0 1-.98.13c-.1-.55.07-1.3.58-1.78.55-.52.9-.82.9-1.73z" fill="#fff" opacity="0.95" />
    </svg>
  )
}
