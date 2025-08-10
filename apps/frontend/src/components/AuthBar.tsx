import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

type Props = {
  apiBase: string
  excludedAirlines: string[]
  onSetExcludedAirlines: (codes: string[]) => void
}

export function AuthBar({ apiBase, excludedAirlines, onSetExcludedAirlines }: Props) {
  const [user, setUser] = useState<any>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null))
    return () => { sub.subscription.unsubscribe() }
  }, [])

  async function authHeader(): Promise<Record<string,string>> {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async function handleLogin() {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) alert(error.message)
  }
  async function handleRegister() {
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) alert(error.message)
    else alert('Check your email to verify your account.')
  }
  async function handleGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google' })
    if (error) alert(error.message)
  }
  async function handleDeleteAccount() {
    if (!confirm("Are you sure? This will delete all your data permanently.")) return
    if (!user?.id) return
    const res = await fetch(`${apiBase || ""}/api/account`, {
      method: "DELETE",
      headers: await authHeader() as HeadersInit
    })
    if (res.ok) {
      alert("Account deleted successfully")
      await supabase.auth.signOut()
    } else {
      alert("Failed to delete account")
    }
  }
  async function handleLogout() {
    await supabase.auth.signOut()
  }
  async function loadPrefs() {
    if (!user?.id) return
    const res = await fetch(`${apiBase || ''}/api/preferences/${user.id}`, { headers: await authHeader() as HeadersInit })
    const data = await res.json()
    if (Array.isArray(data.excludedAirlines)) onSetExcludedAirlines(data.excludedAirlines)
  }
  async function savePrefs() {
    if (!user?.id) return
    const res = await fetch(`${apiBase || ''}/api/preferences/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...(await authHeader()) } as HeadersInit,
      body: JSON.stringify({ excludedAirlines })
    })
    if (!res.ok) alert('Failed to save preferences')
  }

  return (
    <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      {user ? (
        <>
          <span style={{ fontSize: 12 }}>Signed in: {user.email}</span>
          <button onClick={loadPrefs}>Load prefs</button>
          <button onClick={savePrefs}>Save prefs</button>
          <button onClick={handleLogout}>Logout</button>
          <button onClick={handleDeleteAccount} style={{ backgroundColor: "#dc2626", color: "white" }}>Delete Account</button>
        </>
      ) : (
        <>
          <input placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input placeholder="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button onClick={handleLogin}>Login</button>
          <button onClick={handleRegister}>Register</button>
          <button onClick={handleGoogle}>Google</button>
        </>
      )}
    </div>
  )
}
