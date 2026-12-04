import { useState } from 'react'
import type { Simulation } from '@/core/engine/Simulation'
import type { TrieCommand, TrieSnapshot } from '@/core/modules/trie/types'
import { useT } from '../../hooks/useT'
import { Button } from '../../primitives/Button'
import { Slider } from '../../primitives/Slider'

type Sim = Simulation<TrieSnapshot, TrieCommand>
const SAMPLE_COUNT = 10

export function TrieSettings({ sim }: { sim: Sim }) {
  const t = useT()
  const [word, setWord] = useState('')
  const [insertRate, setInsertRate] = useState(() => sim.getSnapshot().insertRate)
  const [searchRate, setSearchRate] = useState(() => sim.getSnapshot().searchRate)
  const text = word.trim().toLowerCase()
  const valid = /^[a-z]{1,10}$/.test(text)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="mb-2 block text-sm text-slate-300" htmlFor="trie-word">{t('trie.set.word')}</label>
        <input
          id="trie-word"
          value={word}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          maxLength={10}
          onChange={(e) => setWord(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && valid) sim.dispatch({ type: 'insert', word: text }) }}
          aria-invalid={word !== '' && !valid}
          className="w-full rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-slate-100 ring-1 ring-inset ring-white/10 focus:outline-none focus:ring-sky-400/50"
        />
        <p className="mt-1.5 text-xs text-slate-500">{t('trie.set.wordRule')}</p>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <Button disabled={!valid} onClick={() => sim.dispatch({ type: 'insert', word: text })}>{t('trie.set.insert')}</Button>
          <Button disabled={!valid} onClick={() => sim.dispatch({ type: 'delete', word: text })}>{t('trie.set.delete')}</Button>
          <Button disabled={!valid} onClick={() => sim.dispatch({ type: 'search', word: text })}>{t('trie.set.search')}</Button>
        </div>
        <Button className="mt-1.5 w-full" disabled={!valid} onClick={() => sim.dispatch({ type: 'prefix', prefix: text })}>
          {t('trie.set.prefix')}
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Button onClick={() => sim.dispatch({ type: 'loadSample', count: SAMPLE_COUNT })}>{t('trie.set.sample', { count: SAMPLE_COUNT })}</Button>
        <Button onClick={() => sim.dispatch({ type: 'clear' })}>{t('trie.set.clear')}</Button>
      </div>
      <Slider label={t('trie.set.insertRate')} value={insertRate} min={0} max={5} step={0.5} valueText={`${insertRate}/s`}
        onChange={(value) => { setInsertRate(value); sim.dispatch({ type: 'setInsertRate', value }) }} />
      <Slider label={t('trie.set.searchRate')} value={searchRate} min={0} max={5} step={0.5} valueText={`${searchRate}/s`}
        onChange={(value) => { setSearchRate(value); sim.dispatch({ type: 'setSearchRate', value }) }} />
      <p className="text-xs text-slate-500">{t('trie.set.hint')}</p>
    </div>
  )
}
