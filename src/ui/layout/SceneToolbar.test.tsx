import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SceneToolbar } from './SceneToolbar'

const noop = () => {}

describe('SceneToolbar', () => {
  it('dört düğmeyi erişilebilir adlarıyla gösterir', () => {
    const html = renderToString(
      <SceneToolbar onZoomIn={noop} onZoomOut={noop} onFit={noop} gridVisible onToggleGrid={noop} />,
    )
    for (const label of ['Yakınlaştır', 'Uzaklaştır', 'Sığdır', 'Izgara']) {
      expect(html).toContain(`aria-label="${label}"`)
    }
  })

  it('ızgara düğmesi açık/kapalı durumunu aria-pressed ile bildirir', () => {
    const render = (gridVisible: boolean) =>
      renderToString(<SceneToolbar onZoomIn={noop} onZoomOut={noop} onFit={noop} gridVisible={gridVisible} onToggleGrid={noop} />)
    expect(render(true)).toContain('aria-pressed="true"')
    expect(render(false)).toContain('aria-pressed="false"')
  })
})
