# Prompt Master para Claude Code

Mod de Claude Code que añade un botón **✨ Prompt Master** encima de la caja del chat. Convierte un borrador escrito deprisa en un prompt claro antes de enviarlo.

## Cómo se usa

1. Escribe tu borrador en la caja del chat, sin enviarlo.
2. Pulsa **✨ Prompt Master** (o escribe `/mejorar-prompt`).
3. Claude lee el borrador, te pregunta lo que falte (como mucho 4 preguntas) y lo reescribe con esta estructura: **Rol**, **Tarea**, **Contexto** y **Formato**.
4. El prompt reescrito aparece en la caja del chat. Lo revisas y lo envías tú.

Cada uso gasta un turno normal de Claude en tu sesión. El mod no envía tu texto a ningún otro servicio. Las preguntas y los prompts salen en español.

## Instalación

En una sesión de terminal de Claude Code:

```
/plugin install prompt-master-boton --marketplace raulrinana/claude-prompt-master
```

Desde la línea de comandos:

```
claude plugin install prompt-master-boton --marketplace raulrinana/claude-prompt-master
```

En la app de escritorio: botón **+** junto a la caja del chat → **Plugins** → **Add marketplace**, escribe `raulrinana/claude-prompt-master` y pulsa **Add plugin**.

## Licencia

[MIT](LICENSE): puedes usarlo, modificarlo y compartirlo, conservando el aviso de la licencia.
