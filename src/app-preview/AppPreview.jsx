import PreviewCloud from './pages/PreviewCloud'
import './app-preview.css'

/** Novas 1 a 4: as telas do app, copiadas do jeito que estão, para testar aqui na landing. Só no dev ou com ?ab. */
export default function AppPreview() {
  return (
    <div className="gwen-app" style={{ position: 'fixed', inset: 0, zIndex: 200 }}>
      <PreviewCloud />
    </div>
  )
}
