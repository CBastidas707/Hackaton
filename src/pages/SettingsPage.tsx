import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { NotionSetup } from '../components/NotionSetup'
import { PageHeader } from '../components/PageHeader'
import { useAuth } from '../context/auth'
import { supabase } from '../lib/supabase'

type Profile = {
  company_name: string | null
  api_key: string
  notion_api_key: string | null
  notion_db_id: string | null
}

const inputClass =
  'w-full bg-[#070c09] border border-green-900/60 rounded-lg px-4 py-3 text-green-100 placeholder:text-green-900/60 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-500/20'

export function SettingsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [companyName, setCompanyName] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!user) {
      return
    }

    const loadProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('company_name, api_key, notion_api_key, notion_db_id')
        .eq('id', user.id)
        .maybeSingle()

      if (error) {
        setMessage(error.message)
        return
      }

      if (data) {
        setProfile(data)
        setCompanyName(data.company_name ?? '')
      }
    }

    void loadProfile()
  }, [user])

  const saveCompany = async () => {
    if (!user) {
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .upsert({ id: user.id, company_name: companyName, updated_at: new Date().toISOString() })
      .select('company_name, api_key, notion_api_key, notion_db_id')
      .single()

    if (error) {
      setMessage(error.message)
      return
    }

    setProfile(data)
    setMessage('Settings guardados.')
  }

  const regenerateApiKey = async () => {
    if (!user) {
      return
    }

    const nextKey = `adk_${crypto.randomUUID().replaceAll('-', '')}`
    const { data, error } = await supabase
      .from('profiles')
      .upsert({ id: user.id, api_key: nextKey, updated_at: new Date().toISOString() })
      .select('company_name, api_key, notion_api_key, notion_db_id')
      .single()

    if (error) {
      setMessage(error.message)
      return
    }

    setProfile(data)
    setMessage('API Key regenerada.')
  }

  const signOut = async () => {
    navigate('/', { replace: true })
    await supabase.auth.signOut()
  }

  return (
    <>
      <PageHeader
        description="Administra datos basicos, API Key y sesion."
        eyebrow="Settings"
        title="Configuracion"
      />

      {message ? (
        <p className="mb-6 rounded-xl border border-green-900/50 bg-green-950/30 p-4 text-sm text-green-400">
          {message}
        </p>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-green-900/50 bg-[#0d1a10] p-7">
          <h2 className="text-xl font-bold text-white">Empresa / usuario</h2>
          <p className="mt-2 text-sm text-green-200/40">{user?.email}</p>
          <label className="mt-6 grid gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.15em] text-green-600">
              Empresa
            </span>
            <input
              className={inputClass}
              onChange={(event) => setCompanyName(event.target.value)}
              value={companyName}
            />
          </label>
          <button
            className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-green-400/50 bg-green-500/15 px-8 py-3 font-bold text-green-200 backdrop-blur-md transition-all hover:border-green-400/80 hover:bg-green-500/28 hover:text-white"
            onClick={() => void saveCompany()}
            type="button"
          >
            Guardar
          </button>
        </div>

        <div className="rounded-xl border border-green-900/50 bg-[#0d1a10] p-7">
          <h2 className="text-xl font-bold text-white">API Key</h2>
          <code className="mt-4 block overflow-x-auto rounded-lg bg-[#070c09] p-4 font-mono text-sm text-green-400">
            {profile?.api_key ?? 'Cargando...'}
          </code>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className="inline-flex items-center rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-green-300/70 backdrop-blur-md transition-all hover:border-white/20 hover:bg-white/10 hover:text-green-200"
              onClick={() => void regenerateApiKey()}
              type="button"
            >
              Regenerar API Key
            </button>
            <button
              className="inline-flex items-center rounded-2xl border border-red-900/50 bg-red-950/20 px-6 py-3 font-semibold text-red-400 transition hover:bg-red-950/40"
              onClick={() => void signOut()}
              type="button"
            >
              Cerrar sesion
            </button>
          </div>
        </div>
      </section>

      <div className="mt-6">
        <NotionSetup
          initialConnected={Boolean(profile?.notion_db_id)}
          initialWorkspace={null}
        />
      </div>
    </>
  )
}
