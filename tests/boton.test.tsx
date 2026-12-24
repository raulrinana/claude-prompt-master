import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'prompt-master-boton',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 80, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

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
    expect(enviados[0]).toContain('haz la tarea completa')
    expect(enviados[0]).not.toContain('colocar_prompt')
    expect(rellenos.at(-1)).toBe('')
    await ui.unmount()
  }
})

test('si no se puede enviar, el borrador vuelve a la caja', async ($, on) => {
  const rellenos: string[] = []
  on('prompt.read', () => ({ value: { text: 'hazme una web', cursor: 13 } }))
  on('prompt.fill', (_, e) => { rellenos.push(e.text); return { isFilled: true, text: e.text } })
  on('prompt.submit', () => { throw new Error('sin conexión') })
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'prompt-master' })
  expect(rellenos.at(-1)).toBe('hazme una web')
  await ui.unmount()
})

// El motor solo deja enviar desde un comando que haya escrito la persona, y aquí no
// la hay: se comprueba que recoge el texto y que, al no poder enviarlo, no lo pierde.
test('/mejorar-prompt recoge el texto escrito detrás', async ($, on) => {
  const rellenos: string[] = []
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  on('prompt.fill', (_, e) => { rellenos.push(e.text); return { isFilled: true, text: e.text } })
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))

  await $.command.run({ command: 'mejorar-prompt', args: 'dime 3 ideas' } as never)
  expect(rellenos.at(-1)).toBe('dime 3 ideas')
})

test('con Claude ocupado, para lo que haya y envía después', async ($, on) => {
  const pasos: string[] = []
  on('prompt.read', () => ({ value: { text: 'lo urgente', cursor: 0 } }))
  on('prompt.fill', (_, e) => ({ isFilled: true, text: e.text }))
  on('turn.abort', (_, e) => { pasos.push(`parar ${e.turnId}`); return { value: undefined } })
  on('prompt.submit', (_, e) => { pasos.push('enviar'); return { text: e.text } })
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))

  await $.turn.start({ text: 'algo largo', turnId: 't1' })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'prompt-master' })
  expect(pasos).toEqual(['parar t1', 'enviar'])
  // El botón sigue ahí mientras trabaja y se puede volver a pulsar.
  await ui.press({ key: 'prompt-master' })
  expect(pasos.filter(p => p === 'enviar').length).toBe(2)
  await ui.unmount()
})

test('un mensaje en cola que se cuela delante se descarta, y el del botón no', async ($, on) => {
  const parados: string[] = []
  on('prompt.read', () => ({ value: { text: 'lo urgente', cursor: 0 } }))
  on('prompt.fill', (_, e) => ({ isFilled: true, text: e.text }))
  on('turn.abort', (_, e) => { parados.push(e.turnId); return { value: undefined } })
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('prompt.submit', async (_, e) => {
    await $.turn.start({ text: 'mensaje en cola', turnId: 'cola' })
    await $.turn.start({ text: 'de un agente', turnId: 'agente', agentId: 'a1' })
    await $.turn.start({ text: e.text, turnId: 'boton' })
    return { text: e.text }
  })
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'prompt-master' })
  expect(parados).toEqual(['cola'])
  await $.turn.start({ text: 'mensaje posterior', turnId: 'despues' })
  expect(parados).toEqual(['cola'])
  await ui.unmount()
})

test('con la caja vacía no para nada', async ($, on) => {
  const parados: string[] = []
  on('prompt.read', () => ({ value: { text: '  ', cursor: 0 } }))
  on('turn.abort', (_, e) => { parados.push(e.turnId); return { value: undefined } })
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('ui.toast', () => ({ value: undefined }))

  await $.turn.start({ text: 'algo largo', turnId: 't1' })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'prompt-master' })
  expect(parados).toEqual([])
  await ui.unmount()
})
