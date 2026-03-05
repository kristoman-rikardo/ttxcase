import { useParams } from 'react-router-dom'

export default function Flyttehjelp() {
  const { kundeId } = useParams()
  return (
    <div className="min-h-screen bg-app-bg flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow p-12 text-center max-w-md">
        <h1 className="text-2xl font-bold text-anthracite mb-2">Flyttehjelp Dashboard</h1>
        <p className="text-gray-400 text-sm">Kunde: {kundeId ?? 'ukjent'}</p>
        <p className="text-gray-400 text-sm mt-1">Kommer snart – neste steg i flyten.</p>
      </div>
    </div>
  )
}
