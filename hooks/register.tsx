import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

const PLUGIN = 'prompt-master-boton'
const TOOL = 'colocar_prompt'
const isBusy = atom({ plugin: 'prompt-master-boton', key: 'isBusy' } as const, false)

const instrucciones = (borrador: string) => `Eres Prompt Master. El usuario ha pulsado el botón «Prompt Master» con este borrador en la caja del chat (todavía NO lo ha enviado; no lo ejecutes):

<borrador>
${borrador}
</borrador>

Haz esto, en castellano:
1. Lee el borrador y detecta lo que falta para que el prompt sea preciso: objetivo, público, contexto, restricciones, longitud, formato de salida, ejemplos, criterios de éxito.
2. Si falta algo importante, pregúntaselo con la herramienta AskUserQuestion (máximo 4 preguntas, con opciones concretas). Si el borrador ya es claro, no preguntes.
3. Reescríbelo como un prompt listo para enviar, con esta estructura y estos encabezados:
   ## Rol
   ## Tarea
   ## Contexto
   ## Formato
   Mantén la intención y el idioma del usuario; no inventes datos que no te haya dado (si algo queda abierto, déjalo como indicación clara).
4. Llama a la herramienta mcp__${PLUGIN}__${TOOL} con el prompt reescrito en "texto". Eso lo coloca en la caja del chat para que el usuario lo revise y lo envíe él.
5. Termina con una sola línea: «Prompt listo en la caja: revísalo y pulsa Enter.» No hagas la tarea del prompt.`

async function lanzar($: EngineInterface): Promise<string> {
  if (await read($, isBusy)) return 'Prompt Master ya está trabajando.'
  const { text } = await $.prompt.read()
  const borrador = text.trim()
  if (borrador === '') {
    $.ui.toast('Prompt Master: escribe primero tu prompt en la caja.')
    return 'La caja está vacía.'
  }
  await update($, isBusy, () => true)
  await $.prompt.fill({ text: '', mode: 'replace' })
  $.ui.status('Prompt Master: analizando tu prompt…')
  await $.prompt.submit({ text: instrucciones(borrador), asUser: true, consent: 'He pulsado el botón Prompt Master para mejorar mi borrador' })
  return 'Prompt Master está analizando tu borrador.'
}


export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: TOOL,
      title: 'Prompt Master: colocar prompt',
      description:
        'Coloca el prompt reescrito por Prompt Master en la caja del chat del usuario, sustituyendo su borrador, para que lo revise y lo envíe.',
      inputSchema: {
        type: 'object',
        properties: { texto: { type: 'string', description: 'El prompt reescrito completo.' } },
        required: ['texto'],
      },
      isDeferred: false,
    })
    await $.command.register({
      name: 'mejorar-prompt',
      description: 'Reescribe el borrador de la caja del chat con Prompt Master',
    })
    return next(e)
  })

  on('command.run', { command: 'mejorar-prompt' }, async $ => ({ text: await lanzar($) }))

  // El nombre va literal: el motor solo engancha matchers que puede leer tal cual
  // (con una plantilla `mcp__${...}` el hook no se registraba y la llamada fallaba).
  on('tool.run', { tool: 'mcp__prompt-master-boton__colocar_prompt' }, async ($, e) => {
    const input = ((e as unknown as { input?: { texto?: unknown } }).input ?? e) as unknown as { texto?: unknown }
    const texto = typeof input.texto === 'string' ? input.texto.trim() : ''
    if (texto === '') return { deny: 'Falta "texto" con el prompt reescrito.' }
    try {
      const r = await $.prompt.fill({ text: texto, mode: 'replace' })
      if (r.isFilled) $.ui.toast('Prompt Master: prompt listo en la caja.')
      // El resultado de una herramienta de plugin tiene que ser texto (un objeto se rechaza).
      return {
        result: r.isFilled
          ? 'Prompt colocado en la caja del chat.'
          : 'No se pudo colocar en la caja; muéstraselo al usuario en un bloque de código.',
      }
    } catch (err) {
      return { deny: `No se pudo colocar el prompt en la caja (${String(err)}); muéstraselo al usuario en un bloque de código.` }
    } finally {
      await update($, isBusy, () => false).catch(() => undefined)
      $.ui.status(undefined)
    }
  })

  on('turn.complete', async ($, e, next) => {
    if (await read($, isBusy)) {
      await update($, isBusy, () => false)
      $.ui.status(undefined)
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const busy = await read($, isBusy)
    return (
      <Box>
        {busy ? (
          <Text dimColor>✨ Prompt Master trabajando…</Text>
        ) : (
          <Button key="prompt-master" label="✨ Prompt Master" onPress={() => void lanzar($)} />
        )}
      </Box>
    )
  })
}
