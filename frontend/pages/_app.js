import '../styles/globals.css'
import { useEffect } from 'react'
import Head from 'next/head'
import Logo from '../components/Logo'

export default function App({ Component, pageProps }) {
  useEffect(() => {
    // minimal client-side polyfills or global hooks could go here
  }, [])
  
  return (
    <>
      <Head>
        <title>Realtime Q&A Dashboard</title>
        <meta name="description" content="Live questions, answers and moderation" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="topbar">
        <div className="brand">
          <div className="logo"><Logo size={28} /></div>
          <div>
            <h1>Realtime Q&A Dashboard</h1>
            <p>Live questions, answers and moderation</p>
          </div>
        </div>
      </div>
      <Component {...pageProps} />
    </>
  )
}
