# Estructura del código

```
src/
  index.ts        Punto de entrada: crea los datos de ejemplo si faltan y conecta el transporte stdio
  server.ts       Crea el servidor MCP y registra las tools
  tools/          Un fichero por tool (descripción, esquemas y handler), más lo que comparten:
    names.ts         Nombres de las tools
    schemas.ts       Esquemas comunes y conversión de un gasto a euros
    money.ts         Conversión entre euros y céntimos
    results.ts       Respuestas de éxito y de error
    dependencies.ts  Lo que las tools reciben: el repositorio y la fecha actual
  domain.ts       Modelo de datos y lógica pura: filtros, orden, resumen y fechas
  repository.ts   Acceso al fichero JSON, con escritura atómica
  sample-data.ts  Datos de ejemplo
  seed.ts         Script de `npm run seed`
  config.ts       Ruta del fichero de datos
test/             Tests de dominio, conversión de importes, repositorio y servidor
```

## Scripts

| Script | Para qué sirve |
|---|---|
| `npm run build` | Compila `src/` a `dist/`. Repítelo cada vez que cambie el código: todo lo que arranca el servidor usa `dist/`. |
| `npm start` | Arranca el servidor a mano, solo para comprobar que no da errores. Muestra un mensaje y se queda esperando; se cierra con `Ctrl+C`. |
| `npm test` | Ejecuta los tests con Vitest. No tocan `data/expenses.json`. |
| `npm run typecheck` | Comprueba los tipos sin compilar. |
| `npm run seed` | **Borra todos los gastos**, también los que hayas añadido tú, y los sustituye por los de ejemplo. Útil para empezar de cero después de una demo. |
| `npm run inspector` | Abre el servidor en el MCP Inspector. |

Para usar el servidor con una IA no hace falta `npm start`: cada aplicación arranca su propio proceso. Si cambias el código, compila y reconecta el servidor en la aplicación.

## Cómo se comunica con la aplicación

La documentación de MCP llama *host* a la aplicación y *cliente* a la parte de ella que habla con cada servidor. La aplicación arranca el servidor y se comunica con él por **stdio** (la entrada y la salida estándar del proceso) con mensajes en formato JSON-RPC.

MCP también define los **resources**, datos de solo lectura que normalmente adjunta el usuario o la aplicación, pero este servidor no ofrece ninguno.

## Decisiones de diseño

- **stdout está reservado para el protocolo.** Con stdio, cualquier `console.log` corrompería los mensajes JSON-RPC; los logs van a stderr con `console.error`.
- **Los importes se guardan en céntimos enteros** para que las sumas sean exactas; las tools trabajan en euros. Ver [docs/adr/0001-importes-en-centimos-enteros.md](adr/0001-importes-en-centimos-enteros.md).
- **«Hoy» y «mes en curso» usan la hora local** del ordenador donde corre el servidor.
- **Escritura atómica**: se escribe un fichero temporal y se renombra, así un corte nunca deja el JSON a medias.
- **Limitación conocida**: cada aplicación arranca su propio proceso. Si dos aplicaciones escriben a la vez, el último puede sobrescribir el cambio del otro. Para un ejemplo didáctico no compensa añadir bloqueos entre procesos.

## Si el servidor no está disponible

Si el MCP falla, una IA con acceso a la carpeta podría buscar los gastos directamente en `data/expenses.json`, sin pasar por las tools ni por sus validaciones. El repositorio lo evita de dos formas:

- **Reglas**: [.claude/settings.json](../.claude/settings.json) deniega a Claude Code leer y editar ese fichero, y [.cursorignore](../.cursorignore) lo oculta al agente de Cursor. Se aplican siempre, también con el servidor conectado, al que no le afectan. Además, Claude Code pide confirmación antes de ejecutar `npm run seed`, que sustituye todos los gastos por datos de ejemplo.
- **Instrucciones**: [CLAUDE.md](../CLAUDE.md) indica a la IA que avise y se detenga. Cursor las recibe a través de [.cursor/rules/expense-data.mdc](../.cursor/rules/expense-data.mdc).

Esto evita atajos, pero **no es una barrera de seguridad**: las reglas no cubren todo lo que puede hacer un script lanzado desde la terminal.

El chat de Claude Desktop no lee estos ficheros. Tampoco accede a tu disco por defecto: si le das acceso a carpetas, deja fuera `data/`.
