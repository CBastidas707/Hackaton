import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { supabase } from '../lib/supabase'
import type { FormEvent, ReactNode } from 'react'

export function LoginPage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  if (session) {
    return <Navigate to="/dashboard" replace />
  }

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/dashboard'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsLoading(true)
    setMessage('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setMessage(error.message)
      setIsLoading(false)
      return
    }

    navigate(from, { replace: true })
  }

  return (
    <AuthScreen
      cta="Entrar"
      footer={
        <>
          No tienes cuenta?{' '}
          <Link className="font-bold text-green-400" to="/register">
            Crear cuenta
          </Link>
        </>
      }
      isLoading={isLoading}
      message={message}
      onEmail={setEmail}
      onPassword={setPassword}
      onSubmit={handleSubmit}
      title="Inicia sesion"
    />
  )
}

type AuthScreenProps = {
  title: string
  cta: string
  message: string
  isLoading: boolean
  footer: ReactNode
  onEmail: (value: string) => void
  onPassword: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function AuthScreen({
  title,
  cta,
  message,
  isLoading,
  footer,
  onEmail,
  onPassword,
  onSubmit,
}: AuthScreenProps) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#070c09] px-5 py-10">
      <form
        className="w-full max-w-md rounded-2xl border border-green-900/50 bg-[#0d1510] p-8"
        onSubmit={onSubmit}
      >
        <Link className="text-xs font-bold uppercase tracking-[0.28em] text-green-400" to="/">
          Agent Desk
        </Link>
        <h1 className="mt-6 text-3xl font-black text-white">{title}</h1>
        <p className="mt-2 text-sm text-green-200/40">
          Administra tus agentes y endpoints desde un solo lugar.
        </p>

        <div className="mt-8 grid gap-4">
          <label className="grid gap-2 text-xs font-bold uppercase tracking-[0.1em] text-green-600">
            Email
            <input
              className="rounded-lg border border-green-900/60 bg-[#0a1208] px-4 py-3 text-green-100 outline-none placeholder:text-green-900 focus:border-green-600 focus:ring-2 focus:ring-green-500/20"
              onChange={(event) => onEmail(event.target.value)}
              required
              type="email"
            />
          </label>
          <label className="grid gap-2 text-xs font-bold uppercase tracking-[0.1em] text-green-600">
            Password
            <input
              className="rounded-lg border border-green-900/60 bg-[#0a1208] px-4 py-3 text-green-100 outline-none placeholder:text-green-900 focus:border-green-600 focus:ring-2 focus:ring-green-500/20"
              minLength={6}
              onChange={(event) => onPassword(event.target.value)}
              required
              type="password"
            />
          </label>
        </div>

        {message ? (
          <p className="mt-4 rounded-lg border border-amber-900/50 bg-amber-950/40 p-3 text-sm text-amber-400">
            {message}
          </p>
        ) : null}

        <button
          className="mt-6 w-full rounded-lg bg-green-500 px-5 py-3 font-bold text-white transition-colors hover:bg-green-400 disabled:cursor-wait disabled:opacity-60"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? 'Procesando...' : cta}
        </button>
        <p className="mt-6 text-center text-sm text-green-800">{footer}</p>
      </form>
    </main>
  )
}
