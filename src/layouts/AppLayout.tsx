import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { OnboardingModal } from '../components/OnboardingModal'
import { useAuth } from '../context/auth'
import { supabase } from '../lib/supabase'

const navItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/agents/new', label: 'Crear agente' },
  { to: '/settings', label: 'Settings' },
]

export function AppLayout() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [showOnboarding, setShowOnboarding] = useState(false)

  useEffect(() => {
    if (!user) return
    const checkOnboarding = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('has_seen_onboarding')
        .eq('id', user.id)
        .single()
      if (data && data.has_seen_onboarding === false) {
        setShowOnboarding(true)
      }
    }
    void checkOnboarding()
  }, [user])

  const handleOnboardingComplete = async () => {
    setShowOnboarding(false)
    if (!user) return
    await supabase
      .from('profiles')
      .update({ has_seen_onboarding: true })
      .eq('id', user.id)
  }

  const handleLogout = async () => {
    navigate('/', { replace: true })
    await supabase.auth.signOut()
  }

  return (
    <div className="min-h-screen bg-[#0d1510]">
      {showOnboarding && <OnboardingModal onComplete={() => void handleOnboardingComplete()} />}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-green-900/40 bg-[#070c09] p-6 lg:block">
        <div className="flex h-full flex-col">
          <div className="mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-green-400">Agent Desk</p>
            <p className="mt-1.5 text-xs text-green-800">Agentes IA via API</p>
          </div>

          <nav className="grid gap-1">
            {navItems.map((item) => (
              <NavLink
                className={({ isActive }) =>
                  `rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-green-900/50 text-green-300'
                      : 'text-green-700 hover:bg-green-900/30 hover:text-green-300'
                  }`
                }
                key={item.to}
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            className="mt-auto rounded-lg border border-red-500/20 px-4 py-2.5 text-left text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/10"
            onClick={() => void handleLogout()}
            type="button"
          >
            Cerrar sesion
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 border-b border-green-900/40 bg-[#070c09]/90 px-5 py-4 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.28em] text-green-400">
              Agent Desk
            </span>
            <div className="flex items-center gap-4">
              <NavLink className="text-sm font-semibold text-green-500" to="/dashboard">
                Dashboard
              </NavLink>
              <button
                className="text-sm font-semibold text-red-300"
                onClick={() => void handleLogout()}
                type="button"
              >
                Salir
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
