import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'prompt-master-boton',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 80, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

test('la herramienta colocar_prompt pone el texto en la caja', async ($, on) => {
  const rellenos: string[] = []
  on('prompt.fill', (_, e) => { rellenos.push(e.text); return { isFilled: true, text: e.text } })
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))

  const r = await $.tool.call({ tool: 'mcp__prompt-master-boton__colocar_prompt', texto: '## Rol\nX' } as never)
  expect(rellenos).toEqual(['## Rol\nX'])
  expect(JSON.stringify(r)).toContain('colocado')
})

test('el botón lee el borrador y lo envía a Claude', async ($, on) => {
  const enviados: string[] = []
  const rellenos: string[] = []
  on('prompt.read', () => ({ value: { text: 'hazme una web', cursor: 13 } }))
  on('prompt.fill', (_, e) => { rellenos.push(e.text); return { isFilled: true, text: e.text } })
  on('prompt.submit', (_, e) => { enviados.push(e.text); return { text: e.text } })
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))

  for (const surface of ['terminal', 'desktop'] as const) {
    enviados.length = 0
    await $.turn.complete({} as never).catch(() => undefined)
    const ui = await $.ui.mount({ ...BAND, surface })
    const b = await ui.find({ key: 'prompt-master' })
    expect(b).toBeDefined()
    await ui.press({ key: 'prompt-master' })
    expect(enviados.length).toBe(1)
    expect(enviados[0]).toContain('hazme una web')
    await ui.unmount()
  }
})
