declare module 'claude-code' {
  interface PluginState {
    'prompt-master-boton': { isBusy: boolean; turnoActual: string }
  }
}
export type Ocupado = boolean
