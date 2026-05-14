import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { supabase } from '../lib/supabase'
import { AuthScreen } from './LoginPage'
import type { FormEvent } from 'react'

export function RegisterPage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  if (session) {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsLoading(true)
    setMessage('')

    const { data, error } = await supabase.auth.signUp({ email, password })

    if (error) {
      setMessage(error.message)
      setIsLoading(false)
      return
    }

    if (!data.session) {
      setMessage('Cuenta creada. Revisa tu email si Supabase pide confirmacion.')
      setIsLoading(false)
      return
    }

    navigate('/dashboard', { replace: true })
  }

  return (
    <AuthScreen
      cta="Crear cuenta"
      footer={
        <>
          Ya tienes cuenta?{' '}
          <Link className="font-bold text-green-400" to="/login">
            Entrar
          </Link>
        </>
      }
      isLoading={isLoading}
      message={message}
      onEmail={setEmail}
      onPassword={setPassword}
      onSubmit={handleSubmit}
      title="Crea tu cuenta"
    />
  )
}
