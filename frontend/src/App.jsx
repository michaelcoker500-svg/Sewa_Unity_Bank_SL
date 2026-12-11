import { useEffect, useState } from 'react'
import { api } from './services/api'

function App() {
  const [health, setHealth] = useState(null)

  useEffect(() => {
    api.getHealth().then(setHealth).catch((error) => {
      setHealth({ status: 'unreachable', detail: error.message })
    })
  }, [])

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-16">
      <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-700">BankWise AI</p>
        <h1 className="mt-3 text-4xl font-bold text-slate-950">Ask. Understand. Compare. Calculate.</h1>
        <p className="mt-4 text-slate-600">The Stage 1 foundation is running.</p>
        <div className="mt-8 rounded-lg bg-slate-950 p-4 text-sm text-slate-100">
          <span className="font-medium">Backend health: </span>
          {health ? JSON.stringify(health) : 'Checking...'}
        </div>
      </section>
    </main>
  )
}

export default App
