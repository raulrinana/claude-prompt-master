import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

const isBusy = atom({ plugin: 'prompt-master-boton', key: 'isBusy' } as const, false)
// Turno de la conversación principal que está en marcha ('' si no hay ninguno).
const turnoActual = atom({ plugin: 'prompt-master-boton', key: 'turnoActual' } as const, '')

const MARCA = 'He pulsado el botón «Prompt Master» con este borrador:'
// Tope de turnos ajenos que se descartan por pulsación, para no parar nunca sin fin.
const MAX_DESCARTES = 20
// Última pulsación cuyo turno aún no ha empezado.
let pendiente: { borrador: string; descartes: number } | undefined

const instrucciones = (borrador: string) => `${MARCA}

<borrador>
${borrador}
</borrador>

Mejóralo y ponte a trabajar en él ahora mismo, en este mismo turno, sin que yo tenga que hacer nada más:
1. Lee el borrador y conviértelo en un prompt preciso con esta estructura: **Rol**, **Tarea**, **Contexto** y **Formato**. Mantén mi intención y mi idioma. Usa lo que ya sabes de esta conversación y del proyecto.
2. No me preguntes lo que falte: elige la opción más razonable y no inventes datos sobre mí; di en una línea qué has supuesto.
3. Enséñame el prompt mejorado, breve, al principio de tu respuesta.
4. Sin esperar mi respuesta, haz la tarea completa siguiendo ese prompt, como si te lo hubiera enviado yo.

Este encargo tiene prioridad sobre todo lo demás: anula cualquier petición anterior de esta sesión que esté a medias o pendiente. No la sigas ni la retomes, salvo que el borrador lo pida. No deshagas lo que ya esté hecho; si algo quedó a medias, dímelo en una línea. Mis reglas permanentes siguen valiendo.

Haz solo lo que pide el borrador. Que haya pulsado el botón no aprueba nada que normalmente me consultarías (borrar, publicar, enviar mensajes, pagar): eso pregúntamelo igual.`

// `escrito` es el texto que va detrás de /mejorar-prompt; sin él se usa el de la caja.
async function lanzar($: EngineInterface, escrito = ''): Promise<string> {
  const borrador = escrito.trim() || (await $.prompt.read()).text.trim()
  if (borrador === '') {
    $.ui.toast('Prompt Master: escribe primero tu prompt en la caja.')
    return 'La caja está vacía.'
  }
  const mio = { borrador, descartes: 0 }
  pendiente = mio
  await update($, isBusy, () => true)
  try {
    await $.prompt.fill({ text: '', mode: 'replace' })
    $.ui.status('Prompt Master: parando lo anterior y poniéndose a ello…')
    const turno = await read($, turnoActual)
    // Si ese turno acaba de terminar, parar falla y da igual: ya no estorba.
    if (turno !== '') await $.turn.abort({ turnId: turno }).catch(() => undefined)
    await $.prompt.submit({
      text: instrucciones(borrador),
      asUser: true,
      consent: 'He pulsado el botón Prompt Master para mejorar mi borrador y ejecutarlo ya, parando lo anterior',
    })
  } catch (err) {
    // Otra pulsación posterior manda: no se toca su texto.
    if (pendiente !== mio) return 'Sustituido por otra pulsación.'
    // Si no se pudo enviar, el borrador vuelve a la caja para no perderlo.
    await update($, isBusy, () => false)
    $.ui.status(undefined)
    await $.prompt.fill({ text: borrador, mode: 'replace' })
    $.ui.toast('Prompt Master: no se pudo enviar; tu texto sigue en la caja.')
    return `No se pudo enviar (${String(err)}).`
  } finally {
    if (pendiente === mio) pendiente = undefined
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

  on('turn.start', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    await update($, turnoActual, () => e.turnId)
    const p = pendiente
    const esMio = p === undefined || (e.text.includes(MARCA) && e.text.includes(p.borrador))
    if (p !== undefined && !esMio && p.descartes < MAX_DESCARTES) {
      // Un mensaje que esperaba en cola se ha colado delante: el botón manda.
      p.descartes++
      await $.turn.abort({ turnId: e.turnId }).catch(() => undefined)
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    await update($, turnoActual, t => (t === e.turnId ? '' : t))
    // El final del turno que se acaba de parar no cuenta como fin del encargo.
    if (pendiente === undefined && (await read($, isBusy))) {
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
      <Box gap={1}>
        <Button key="prompt-master" label="✨ Prompt Master" onPress={() => void lanzar($)} />
        {busy ? <Text dimColor>trabajando…</Text> : null}
      </Box>
    )
  })
}
