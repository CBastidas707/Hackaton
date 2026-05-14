import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/PageHeader'
import { supabase } from '../../lib/supabase'
import type { AgentLog } from '../../types/agent'

export function AgentLogsPage() {
  const { id } = useParams()
  const [logs, setLogs] = useState<AgentLog[]>([])
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!id) {
      return
    }

    const loadLogs = async () => {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('agent_logs')
        .select('*')
        .eq('agent_id', id)
        .order('created_at', { ascending: false })

      if (error) {
        setMessage(error.message)
      } else {
        setLogs(data ?? [])
      }

      setIsLoading(false)
    }

    void loadLogs()
  }, [id])

  return (
    <>
      <PageHeader
        action={
          <Link
            className="inline-flex items-center rounded-2xl border border-white/12 bg-white/5 px-6 py-3 font-semibold text-green-300/70 backdrop-blur-md transition-all hover:border-white/20 hover:bg-white/10 hover:text-green-200"
            to={`/agents/${id}`}
          >
            Volver al agente
          </Link>
        }
        description="Historial de ejecuciones guardado en agent_logs."
        eyebrow="Logs"
        title="Ejecuciones del agente"
      />

      {message ? (
        <p className="mb-6 rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-sm text-red-400">
          {message}
        </p>
      ) : null}
      {isLoading ? <p className="text-sm text-green-700">Cargando logs...</p> : null}

      <div className="overflow-hidden rounded-xl border border-green-900/50 bg-[#0d1a10]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-green-900/50 bg-[#0a1208]">
              <tr>
                {['created_at', 'input message', 'output reply', 'lead_score', 'next_step', 'status'].map(
                  (col) => (
                    <th
                      className="px-5 py-4 text-xs font-bold uppercase tracking-[0.15em] text-green-600"
                      key={col}
                    >
                      {col}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-green-900/30">
              {logs.map((log) => (
                <tr className="transition hover:bg-green-900/10" key={log.id}>
                  <td className="px-5 py-4 text-green-200/40">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="px-5 py-4 text-green-200/70">{log.input_message}</td>
                  <td className="px-5 py-4 text-green-200/70">{log.output_reply}</td>
                  <td className="px-5 py-4 font-bold text-green-300">{log.lead_score ?? '-'}</td>
                  <td className="px-5 py-4 text-green-200/70">{log.next_step ?? '-'}</td>
                  <td className="px-5 py-4">
                    <span className="rounded-full border border-green-700/40 bg-green-900/30 px-3 py-1 text-xs font-bold uppercase text-green-400">
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
              {!isLoading && logs.length === 0 ? (
                <tr>
                  <td className="px-5 py-10 text-center text-sm text-green-200/40" colSpan={6}>
                    Todavia no hay ejecuciones para este agente.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
