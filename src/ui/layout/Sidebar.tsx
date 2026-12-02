import { isReady, type ModuleInfo } from '@/modules/types'

interface SidebarProps {
  modules: readonly ModuleInfo[]
  activeId: string
  onSelect: (id: string) => void
}

/** Geniş ekranda sol kenar menüsü; dar ekranda üstte yatay sekme çubuğu. */
export function Sidebar({ modules, activeId, onSelect }: SidebarProps) {
  return (
    <nav className="flex items-center gap-3 overflow-x-auto bg-slate-900 p-3 lg:flex-col lg:items-stretch lg:gap-0 lg:overflow-visible">
      <h1 className="shrink-0 px-2 text-sm font-semibold tracking-wide text-sky-400 lg:mb-4">
        <span className="hidden sm:inline">Sistem Mimarisi Simülatörü</span>
        <span className="sm:hidden">Simülatör</span>
      </h1>
      <ul className="flex gap-1 lg:flex-col">
        {modules.map((m) => (
          <li key={m.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(m.id)}
              className={`flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition-colors ${
                m.id === activeId
                  ? 'bg-sky-400/10 text-sky-300'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {m.label}
              {!isReady(m) && <span className="text-xs text-slate-600">yakında</span>}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-auto hidden space-y-1 border-t border-slate-800 px-2 pt-3 text-xs text-slate-500 lg:block">
        <div className="font-medium text-slate-400">Kısayollar</div>
        <div>Boşluk: duraklat / devam</div>
        <div>R: sıfırla · + / −: hız</div>
        <div>←/→: önceki/sonraki adım (B-Tree)</div>
        <div className="pt-1">Sahne: sürükle = kaydır, tekerlek = yakınlaştır, çift tık = sıfırla</div>
      </div>
    </nav>
  )
}
