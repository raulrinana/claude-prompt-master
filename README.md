# Prompt Master para Claude Code

Mod de Claude Code que añade un botón **✨ Prompt Master** encima de la caja del chat. Convierte un borrador escrito deprisa en un prompt claro y lo ejecuta al momento, con un solo clic.

## Cómo se usa

1. Escribe tu borrador en la caja del chat, sin enviarlo.
2. Pulsa **✨ Prompt Master** (o escribe `/mejorar-prompt` seguido de tu texto).
3. Claude lo reescribe con esta estructura: **Rol**, **Tarea**, **Contexto** y **Formato**, te enseña el resultado y se pone a hacer la tarea en el mismo turno. No tienes que pulsar nada más.

**Tiene prioridad sobre todo.** Si Claude está ocupado, el botón para lo que esté haciendo, descarta los mensajes que esperaban en cola en esa sesión y se pone con tu texto. No deshace lo que ya estuviera hecho.

Si falta algún dato, Claude elige lo más razonable y te dice qué ha supuesto. Las acciones delicadas (borrar, publicar, pagar…) te las sigue consultando.

Cada uso gasta un turno normal de Claude en tu sesión. El mod no envía tu texto a ningún otro servicio. Las instrucciones del mod están en español.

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
