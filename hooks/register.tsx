import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

const isBusy = atom({ plugin: 'prompt-master-boton', key: 'isBusy' } as const, false)

const instrucciones = (borrador: string) => `He pulsado el botón «Prompt Master» con este borrador:

<borrador>
${borrador}
</borrador>

Mejóralo y ponte a trabajar en él ahora mismo, en este mismo turno, sin que yo tenga que hacer nada más:
1. Lee el borrador y conviértelo en un prompt preciso con esta estructura: **Rol**, **Tarea**, **Contexto** y **Formato**. Mantén mi intención y mi idioma. Usa lo que ya sabes de esta conversación y del proyecto.
2. No me preguntes lo que falte: elige la opción más razonable y no inventes datos sobre mí; di en una línea qué has supuesto.
3. Enséñame el prompt mejorado, breve, al principio de tu respuesta.
4. Sin esperar mi respuesta, haz la tarea completa siguiendo ese prompt, como si te lo hubiera enviado yo.

Haz solo lo que pide el borrador. Que haya pulsado el botón no aprueba nada que normalmente me consultarías (borrar, publicar, enviar mensajes, pagar): eso pregúntamelo igual.`

// `escrito` es el texto que va detrás de /mejorar-prompt; sin él se usa el de la caja.
async function lanzar($: EngineInterface, escrito = ''): Promise<string> {
  if (await read($, isBusy)) return 'Prompt Master ya está trabajando.'
  const borrador = escrito.trim() || (await $.prompt.read()).text.trim()
  if (borrador === '') {
    $.ui.toast('Prompt Master: escribe primero tu prompt en la caja.')
    return 'La caja está vacía.'
  }
  await update($, isBusy, () => true)
  try {
    await $.prompt.fill({ text: '', mode: 'replace' })
    $.ui.status('Prompt Master: mejorando tu prompt y poniéndose a ello…')
    await $.prompt.submit({
      text: instrucciones(borrador),
      asUser: true,
      consent: 'He pulsado el botón Prompt Master para mejorar mi borrador y ejecutarlo',
    })
  } catch (err) {
    // Si no se pudo enviar, el borrador vuelve a la caja para no perderlo.
    await update($, isBusy, () => false)
    $.ui.status(undefined)
    await $.prompt.fill({ text: borrador, mode: 'replace' })
    $.ui.toast('Prompt Master: no se pudo enviar; tu texto sigue en la caja.')
    return `No se pudo enviar (${String(err)}).`
  }
  return 'Prompt Master está mejorando tu prompt y se pone a ello.'
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'mejorar-prompt',
      description: 'Mejora con Prompt Master el texto que escribas detrás y lo ejecuta',
    })
    return next(e)
  })

  on('command.run', { command: 'mejorar-prompt' }, async ($, e) => ({ text: await lanzar($, e.args) }))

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
