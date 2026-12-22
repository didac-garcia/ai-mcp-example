# Servidor MCP de gastos personales

Servidor MCP de ejemplo, escrito en TypeScript, para aprender qué es el **Model Context Protocol** y cómo funciona. Permite que una IA (Claude Desktop, Cursor o Claude Code) consulte y registre gastos personales guardados en un fichero JSON local.

## 1. Qué es un MCP

Un modelo de lenguaje solo sabe lo que aprendió al entrenarse y lo que le escribes en el chat: no puede ver tus datos ni hacer nada en tus sistemas. **MCP** es un protocolo estándar que conecta la IA con programas que sí pueden hacerlo.

Intervienen tres piezas:

- **Cliente**: la aplicación de IA que usas (Claude Desktop, Cursor, Claude Code). Arranca el servidor y hace de intermediario entre él y el modelo.
- **Servidor**: un programa pequeño, como este, que sabe hacer unas pocas cosas concretas. Aquí, consultar y modificar tus gastos.
- **Tools**: cada una de esas cosas. Tienen un nombre, una descripción y unos parámetros, que el modelo lee para decidir cuál usar.

Por ejemplo, si preguntas «¿En qué gasté más este mes?»:

1. El cliente envía al modelo tu pregunta y la lista de tools disponibles.
2. El modelo decide que necesita `summary_by_category` y pide usarla.
3. El cliente llama a esa tool en el servidor, que lee los gastos y devuelve el total por categoría.
4. El modelo recibe esos datos y te responde: «En casa, 850 €».

Con MCP, el modelo no toca tus datos directamente: solo puede pedir lo que ofrecen las tools. Este servidor ofrece cuatro:

| Tool | Qué hace |
|---|---|
| `list_expenses` | Lista gastos, con filtros opcionales por rango de fechas (`from`, `to`) y categoría (`category`). |
| `summary_by_category` | Total por categoría en un rango de fechas; por defecto, el mes en curso. |
| `add_expense` | Registra un gasto (`amount` en euros, `category`, `description`, `date` opcional: por defecto, hoy). |
| `delete_expense` | Borra un gasto por su `id`. |

Las categorías son `food`, `transport`, `leisure`, `home`, `health` y `other`. El vocabulario del dominio está en [CONTEXT.md](CONTEXT.md).

**Detalles técnicos**: el cliente y el servidor se comunican por **stdio** (la entrada y la salida estándar del proceso) con mensajes en formato JSON-RPC. MCP también define los **resources**, datos de solo lectura que normalmente adjunta el usuario o la aplicación, pero este servidor no ofrece ninguno.

## 2. Instalación y compilación

Necesitas **Node.js 26 o superior**.

```powershell
git clone <url-del-repositorio>
cd ai-mcp-example
npm install
npm run build
```

Al arrancar por primera vez, el servidor crea `data/expenses.json` con unos 25 gastos de ejemplo de los últimos meses, con fechas relativas al día de hoy. Ese fichero no se versiona.

| Script | Para qué sirve |
|---|---|
| `npm run build` | Compila `src/` a `dist/`. Repítelo cada vez que cambie el código: todo lo que arranca el servidor usa `dist/`. |
| `npm start` | Arranca el servidor a mano, solo para comprobar que no da errores. Muestra un mensaje y se queda esperando; se cierra con `Ctrl+C`. |
| `npm test` | Ejecuta los tests con Vitest. No tocan `data/expenses.json`. |
| `npm run typecheck` | Comprueba los tipos sin compilar. |
| `npm run seed` | **Borra todos los gastos**, también los que hayas añadido tú, y los sustituye por los de ejemplo. Útil para empezar de cero después de una demo. |
| `npm run inspector` | Abre el servidor en el MCP Inspector. |

**Para usar el servidor con una IA no hace falta `npm start`**: cada cliente arranca su propio proceso (ver la [sección 4](#4-conectarlo-a-un-cliente)). Si cambias el código, compila y reconecta el servidor en el cliente.

## 3. Probarlo con el Inspector

El [MCP Inspector](https://github.com/modelcontextprotocol/inspector) es un cliente MCP de depuración: muestra las tools tal como las ve el modelo y los mensajes en crudo.

```powershell
npm run inspector
```

Se abre una página en el navegador. Pulsa **Connect** y, en la pestaña **Tools**:

1. **List Tools**: verás las cuatro tools con su descripción y su esquema JSON. Es exactamente lo que lee el modelo para decidir qué hacer.
2. Elige `summary_by_category` y pulsa **Run Tool** sin argumentos: devuelve el resumen del mes en curso.
3. Prueba `add_expense` con un importe negativo: la respuesta llega con `isError: true` y un mensaje que explica el problema. El servidor no se cae; el modelo lee el error y puede corregirse.

## 4. Conectarlo a un cliente

Todos los clientes hacen lo mismo: ejecutan `node <repo>\dist\index.js`. Compila (`npm run build`) antes de conectar.

### Claude Code

El repositorio ya incluye [.mcp.json](.mcp.json) con el servidor configurado para este proyecto. Abre Claude Code **desde la raíz del repositorio** (la ruta `dist/index.js` es relativa a esa carpeta) y acepta el servidor cuando te lo pregunte. Compruébalo con `/mcp`.

Es equivalente a ejecutar, desde la raíz del repositorio:

```powershell
claude mcp add --transport stdio --scope project expenses -- node dist/index.js
```

Para tenerlo disponible en todos tus proyectos, usa `--scope user` y una ruta absoluta:

```powershell
claude mcp add --transport stdio --scope user expenses -- node C:\Users\tu-usuario\repos\ai-mcp-example\dist\index.js
```

### Cursor

El repositorio ya incluye [.cursor/mcp.json](.cursor/mcp.json), que usa `${workspaceFolder}` para no depender de dónde esté clonado. Abre la carpeta del repositorio en Cursor y activa el servidor `expenses` en **Settings → MCP**.

### Claude Desktop

Claude Desktop no lee la configuración del proyecto, así que necesita una ruta absoluta. Abre **Settings → Developer → Edit Config**, que abre `%APPDATA%\Claude\claude_desktop_config.json`, y añade:

```json
{
  "mcpServers": {
    "expenses": {
      "command": "node",
      "args": ["C:\\Users\\tu-usuario\\repos\\ai-mcp-example\\dist\\index.js"]
    }
  }
}
```

En JSON la barra invertida es un carácter especial, así que cada `\` de la ruta se escribe `\\`. Cierra Claude Desktop del todo (también desde el icono de la bandeja del sistema) y vuelve a abrirlo.

> **Si usas fnm, nvm-windows u otro gestor de versiones de Node**, puede que Claude Desktop y Cursor no encuentren `node`, porque no arrancan desde tu terminal. En ese caso pon en `command` la ruta absoluta de `node.exe` (también con `\\`).

### Si el servidor no está disponible

Si el MCP falla, una IA con acceso a la carpeta podría buscar los gastos directamente en `data/expenses.json`, sin pasar por las tools ni por sus validaciones. El repositorio lo evita de dos formas:

- **Reglas**: [.claude/settings.json](.claude/settings.json) deniega a Claude Code leer y editar ese fichero, y [.cursorignore](.cursorignore) lo oculta al agente de Cursor. Se aplican siempre, también con el servidor conectado, al que no le afectan. Además, Claude Code pide confirmación antes de ejecutar `npm run seed`, que sustituye todos los gastos por datos de ejemplo.
- **Instrucciones**: [CLAUDE.md](CLAUDE.md) indica a la IA que avise y se detenga. Cursor las recibe a través de [.cursor/rules/expense-data.mdc](.cursor/rules/expense-data.mdc).

Esto evita atajos, pero **no es una barrera de seguridad**: las reglas no cubren todo lo que puede hacer un script lanzado desde la terminal.

El chat de Claude Desktop no lee estos ficheros. Tampoco accede a tu disco por defecto: si le das acceso a carpetas, deja fuera `data/`.

## 5. Demo: antes y después de conectar el MCP

Haz estas preguntas **primero sin el servidor conectado** y después con él. Si ya lo has conectado, desactívalo antes: en Claude Code, desde `/mcp`; en Cursor, desde **Settings → MCP**.

1. «¿En qué gasté más este mes?»
2. «Añade la comida de hoy, 12 €, y dime cuánto llevo en comida este mes.»
3. «Enséñame los gastos de transporte de los últimos dos meses.»
4. «Borra el gasto de la donación.»

**Sin MCP**, la IA solo puede decir que no tiene acceso a tus gastos, o inventarse una respuesta.

**Con MCP**, fíjate en que:

- La IA elige sola la tool adecuada a partir de su descripción, y en la pregunta 2 encadena dos (`add_expense` y después `summary_by_category`).
- Traduce lenguaje natural a argumentos: «comida» pasa a `category: "food"`; «los últimos dos meses», a fechas concretas.
- En la pregunta 4 primero busca el `id` con `list_expenses`. Además, `delete_expense` está marcada como destructiva (`destructiveHint`), y los clientes pueden usar esa marca para pedir confirmación antes de ejecutarla.
- Los datos cambian de verdad: abre `data/expenses.json` para comprobarlo. Al terminar, puedes volver a los datos de ejemplo con `npm run seed`, pero perderás todos los gastos que hayas registrado.

## 6. Ejercicio: añadir una tool nueva

Vamos a añadir `top_expenses`, que devuelve los N gastos más altos de un rango de fechas.

1. **Lógica de dominio.** En [src/domain.ts](src/domain.ts), añade una función pura que reciba los gastos, el rango y N, y devuelva los N gastos de mayor importe. No debe saber nada de MCP ni de ficheros.
2. **Test.** En [test/domain.test.ts](test/domain.test.ts), prueba la función: orden, límite N y rango vacío. Ejecuta `npm test`.
3. **Registrar la tool.** Crea `src/tools/top-expenses.ts` con una función `registerTopExpenses`, copiando la estructura de [src/tools/list-expenses.ts](src/tools/list-expenses.ts), y llámala desde `createServer`, en [src/server.ts](src/server.ts):
   - **Nombre**: añádelo a `TOOL_NAMES`, en [src/tools/names.ts](src/tools/names.ts), y úsalo desde ahí. En minúsculas y con `_`. La especificación solo admite letras ASCII, dígitos, `_`, `-` y `.` (nada de `ñ` ni tildes).
   - **`description`**: escrita para el modelo. Di qué hace, qué devuelve y cuándo usarla. Es lo que más influye en que el modelo la use bien.
   - **`inputSchema`**: con zod, con `.describe()` en cada parámetro (por ejemplo, `limit: z.int().min(1).max(20).default(5)`).
   - **`outputSchema`** y **`annotations`** (`readOnlyHint: true`, porque solo lee).
   - **Handler**: lee los gastos con `repository.getAll()`, llama a tu función y devuelve `success({ ... })`, con importes en euros (`toExpenseOutput`).
4. **Probar.** `npm run build` y `npm run inspector`: la tool nueva debe aparecer en la lista. Llámala con argumentos válidos y con otros que no lo sean.
5. **Usarla.** Reinicia el cliente (o reconecta el servidor desde `/mcp` en Claude Code) y pregunta: «¿Cuáles han sido mis 3 gastos más caros este mes?».

## Estructura del código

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

Decisiones de diseño que conviene conocer:

- **stdout está reservado para el protocolo.** Con stdio, cualquier `console.log` corrompería los mensajes JSON-RPC; los logs van a stderr con `console.error`.
- **Los importes se guardan en céntimos enteros** para que las sumas sean exactas; las tools trabajan en euros. Ver [docs/adr/0001-importes-en-centimos-enteros.md](docs/adr/0001-importes-en-centimos-enteros.md).
- **«Hoy» y «mes en curso» usan la hora local** del ordenador donde corre el servidor.
- **Escritura atómica**: se escribe un fichero temporal y se renombra, así un corte nunca deja el JSON a medias.
- **Limitación conocida**: cada cliente arranca su propio proceso. Si dos clientes escriben a la vez, el último puede sobrescribir el cambio del otro. Para un ejemplo didáctico no compensa añadir bloqueos entre procesos.
