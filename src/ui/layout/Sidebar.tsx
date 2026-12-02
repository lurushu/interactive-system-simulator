import { LANGS, type Lang } from '@/i18n'
import { isReady, type ModuleInfo } from '@/modules/types'
import { useAppStore } from '@/state/appStore'
import { useLang } from '../hooks/useLang'
import { useT } from '../hooks/useT'

interface SidebarProps {
  modules: readonly ModuleInfo[]
  activeId: string
  onSelect: (id: string) => void
}

/** TR | EN geçiş düğmesi: seçili dil vurgulanır, seçim localStorage'a kaydedilir. */
export function LanguageSwitch() {
  const lang = useLang()
  const setLang = useAppStore((s) => s.setLang)
  const t = useT()
  return (
    <div role="group" aria-label={t('lang.label')} className="flex shrink-0 overflow-hidden rounded-md border border-slate-700 text-xs">
      {LANGS.map((code: Lang) => (
        <button
          key={code}
          type="button"
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className={`px-2.5 py-1 font-medium uppercase transition-colors ${
            lang === code ? 'bg-sky-400/15 text-sky-300' : 'text-slate-400 hover:bg-slate-800'
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  )
}

/** Geniş ekranda sol kenar menüsü; dar ekranda üstte yatay sekme çubuğu. */
export function Sidebar({ modules, activeId, onSelect }: SidebarProps) {
  const t = useT()
  return (
    <nav className="flex items-center gap-3 overflow-x-auto bg-slate-900 p-3 lg:flex-col lg:items-stretch lg:gap-0 lg:overflow-visible">
      <h1 className="shrink-0 px-2 text-sm font-semibold tracking-wide text-sky-400 lg:mb-4">
        <span className="hidden sm:inline">{t('app.title')}</span>
        <span className="sm:hidden">{t('app.titleShort')}</span>
      </h1>
      <ul className="flex gap-1 lg:flex-col">
        {modules.map((module) => (
          <li key={module.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(module.id)}
              className={`flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition-colors ${
                module.id === activeId
                  ? 'bg-sky-400/10 text-sky-300'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {module.label}
              {!isReady(module) && <span className="text-xs text-slate-600">{t('sidebar.soon')}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div className="ml-auto lg:ml-0 lg:mt-4">
        <LanguageSwitch />
      </div>
      <div className="mt-auto hidden space-y-1 border-t border-slate-800 px-2 pt-3 text-xs text-slate-500 lg:block">
        <div className="font-medium text-slate-400">{t('sidebar.shortcuts')}</div>
        <div>{t('sidebar.sc.pause')}</div>
        <div>{t('sidebar.sc.resetSpeed')}</div>
        <div>{t('sidebar.sc.steps')}</div>
        <div className="pt-1">{t('sidebar.sc.scene')}</div>
      </div>
    </nav>
  )
}
