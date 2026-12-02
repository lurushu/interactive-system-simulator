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
    <div role="group" aria-label={t('lang.label')} className="flex shrink-0 gap-0.5 rounded-lg bg-slate-800/60 p-0.5 text-[11px] ring-1 ring-inset ring-white/5">
      {LANGS.map((code: Lang) => (
        <button
          key={code}
          type="button"
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className={`rounded-md px-2.5 py-1 font-semibold uppercase tracking-wide transition-colors ${
            lang === code ? 'bg-slate-700 text-slate-50' : 'text-slate-500 hover:text-slate-300'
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
    <nav className="flex items-center gap-3 overflow-x-auto bg-slate-950 p-3 lg:flex-col lg:items-stretch lg:gap-0 lg:overflow-visible lg:px-4 lg:py-5">
      <h1 className="flex shrink-0 items-center gap-2.5 px-2 text-[13px] font-semibold tracking-tight text-slate-100 lg:mb-7">
        <span aria-hidden className="grid h-6 w-6 place-items-center rounded-md bg-sky-400/15 ring-1 ring-inset ring-sky-400/30">
          <span className="h-2 w-2 rounded-sm bg-sky-400" />
        </span>
        <span className="hidden sm:inline">{t('app.title')}</span>
        <span className="sm:hidden">{t('app.titleShort')}</span>
      </h1>
      <ul className="flex gap-0.5 lg:flex-col">
        {modules.map((module) => (
          <li key={module.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(module.id)}
              aria-current={module.id === activeId ? 'page' : undefined}
              className={`flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                module.id === activeId
                  ? 'bg-slate-800/80 text-slate-50'
                  : 'text-slate-500 hover:bg-slate-900 hover:text-slate-200'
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
      <div className="mt-auto hidden space-y-1.5 px-2 pt-4 text-[11px] leading-relaxed text-slate-600 lg:block">
        <div className="font-medium uppercase tracking-[0.12em] text-slate-500">{t('sidebar.shortcuts')}</div>
        <div>{t('sidebar.sc.pause')}</div>
        <div>{t('sidebar.sc.resetSpeed')}</div>
        <div>{t('sidebar.sc.steps')}</div>
        <div className="pt-1">{t('sidebar.sc.scene')}</div>
      </div>
    </nav>
  )
}
