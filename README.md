# Servidor MCP de gastos personales

Servidor MCP de ejemplo, escrito en TypeScript, para aprender qué es el **Model Context Protocol** y cómo funciona. Permite que una IA (Claude Desktop, Cursor o Claude Code) consulte y registre gastos personales guardados en un fichero JSON local.

## 1. Qué es un MCP

> **¿Solo quieres entender la idea?** Empieza por la [**web de este proyecto**](https://didac-garcia.github.io/ai-mcp-example/), sin instalar nada. En dos capítulos breves e interactivos explica qué es MCP y cómo es una tool por dentro.

**MCP** es un protocolo estándar que conecta la IA con programas, llamados **servidores**, que le dan acceso a datos y acciones. Cada servidor ofrece unas funciones concretas, las **tools**; las de este sirven para consultar, añadir y borrar tus gastos.

Por ejemplo, si preguntas «¿En qué gasté más este mes?»:

1. La **aplicación** de IA que usas (Claude Code, Cursor, Claude Desktop) envía al modelo tu pregunta y la lista de tools, cada una con su nombre, su descripción y sus parámetros.
2. El modelo decide que necesita `summary_by_category` y pide usarla.
3. La aplicación llama a esa tool en el servidor, que lee los gastos y devuelve el total por categoría.
4. El modelo recibe esos datos y te responde: «En la categoría hogar: 850 €».

Este servidor ofrece cuatro tools:

| Tool | Qué hace |
|---|---|
| `list_expenses` | Lista gastos, con filtros opcionales por rango de fechas (`from`, `to`) y categoría (`category`). |
| `summary_by_category` | Total por categoría en un rango de fechas; por defecto, el mes en curso. |
| `add_expense` | Registra un gasto (`amount` en euros, `category`, `description`, `date` opcional: por defecto, hoy). |
| `delete_expense` | Borra un gasto por su `id`. |

Las categorías son `food`, `transport`, `leisure`, `home`, `health` y `other`. El vocabulario del dominio está en [CONTEXT.md](CONTEXT.md), y los detalles del protocolo, en [Estructura del código](docs/estructura-del-codigo.md#cómo-se-comunica-con-la-aplicación).

## 2. Instalación y compilación

Necesitas [**Git**](https://git-scm.com/downloads) y [**Node.js 26 o superior**](https://nodejs.org/es/download). Para comprobar si los tienes, abre una terminal (en Windows, **PowerShell**) y ejecuta:

```powershell
git --version
node --version
```

En la misma terminal, ve a la carpeta donde quieras guardar el proyecto y ejecuta:

```powershell
git clone https://github.com/didac-garcia/ai-mcp-example.git
cd ai-mcp-example
npm install
npm run build
```

Esto descarga el proyecto, instala sus dependencias y lo compila.

Al arrancar por primera vez, el servidor crea `data/expenses.json` con unos 25 gastos de ejemplo de los últimos meses, con fechas relativas al día de hoy. Ese fichero no se versiona.

| Script | Para qué sirve |
|---|---|
| `npm run build` | Compila `src/` a `dist/`. Repítelo cada vez que cambie el código: todo lo que arranca el servidor usa `dist/`. |
| `npm start` | Arranca el servidor a mano, solo para comprobar que no da errores. Muestra un mensaje y se queda esperando; se cierra con `Ctrl+C`. |
| `npm test` | Ejecuta los tests con Vitest. No tocan `data/expenses.json`. |
| `npm run typecheck` | Comprueba los tipos sin compilar. |
| `npm run seed` | **Borra todos los gastos**, también los que hayas añadido tú, y los sustituye por los de ejemplo. Útil para empezar de cero después de una demo. |
| `npm run inspector` | Abre el servidor en el MCP Inspector. |

**Para usar el servidor con una IA no hace falta `npm start`**: cada aplicación arranca su propio proceso (ver la [sección 4](#4-conectarlo-a-una-aplicación)). Si cambias el código, compila y reconecta el servidor en la aplicación.

## 3. Probarlo con el Inspector

El [MCP Inspector](https://github.com/modelcontextprotocol/inspector) es una herramienta de depuración que se conecta al servidor como lo haría una aplicación de IA: muestra las tools tal como las ve el modelo y los mensajes en crudo.

En la terminal, desde la carpeta del proyecto (`ai-mcp-example`), ejecuta:

```powershell
npm run inspector
```

Se abre una página en el navegador. Pulsa **Connect** y, en la pestaña **Tools**:

1. **List Tools**: verás las cuatro tools con su descripción y su esquema JSON. Es exactamente lo que lee el modelo para decidir qué hacer.
2. Elige `summary_by_category` y pulsa **Run Tool** sin argumentos: devuelve el resumen del mes en curso.
3. Prueba `add_expense` con un importe negativo: la respuesta llega con `isError: true` y un mensaje que explica el problema. El servidor no se cae; el modelo lee el error y puede corregirse.

## 4. Conectarlo a una aplicación

Sigue **solo las instrucciones de la aplicación que uses**: [Claude Code](#claude-code), [Cursor](#cursor-ahora-grok-build) o [Claude Desktop](#claude-desktop). No hace falta configurar las tres.

Todas las aplicaciones hacen lo mismo: ejecutan `node <repo>\dist\index.js`. Compila (`npm run build`) antes de conectar. En todas, el servidor aparece con el nombre `expenses`.

### Claude Code

El repositorio ya incluye [.mcp.json](.mcp.json) con el servidor configurado para este proyecto. En la terminal, **desde la carpeta del proyecto** (`ai-mcp-example`; la ruta `dist/index.js` es relativa a ella), ejecuta:

```powershell
claude
```

Acepta el servidor cuando te lo pregunte. Para comprobar que está conectado, escribe `/mcp` dentro de Claude Code.

Para tenerlo disponible en todos tus proyectos, ejecuta esto en la terminal, desde cualquier carpeta. Cambia la ruta por la de tu ordenador:

```powershell
claude mcp add --transport stdio --scope user expenses -- node C:\Users\tu-usuario\repos\ai-mcp-example\dist\index.js
```

### Cursor (ahora Grok Build)

El repositorio ya incluye [.cursor/mcp.json](.cursor/mcp.json), que usa `${workspaceFolder}` para no depender de dónde esté clonado.

1. Abre la carpeta del proyecto (`ai-mcp-example`) en la aplicación.
2. En la barra lateral, entra en **Personalizar > MCPs** (*Customize > MCPs*). Si no ves esa opción, abre **Configuración**, busca «mcp» y pulsa **Abrir MCP**.
3. Comprueba que `expenses` está activado; si no, actívalo con su interruptor.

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

## 5. Pruébalo con tu IA

Con el servidor conectado, prueba estas peticiones:

1. «¿En qué gasté más este mes?»
2. «Añade la comida de hoy, 12 €, y dime cuánto llevo en comida este mes.»
3. «Enséñame los gastos de transporte de los últimos dos meses.»
4. «Borra el gasto de la donación.»
5. «Prepara un PDF con un informe de todos mis gastos. Que tenga aspecto profesional y un único acento de color.»

Fíjate en que:

- La IA elige sola la tool adecuada a partir de su descripción, y en la petición 2 encadena dos (`add_expense` y después `summary_by_category`).
- Traduce lenguaje natural a argumentos: «comida» pasa a `category: "food"`; «los últimos dos meses», a fechas concretas.
- En la petición 4 primero busca el `id` con `list_expenses`. Además, `delete_expense` está marcada como destructiva (`destructiveHint`), y las aplicaciones pueden usar esa marca para pedir confirmación antes de ejecutarla.
- En la petición 5, el servidor solo aporta los datos, con `list_expenses`; el PDF lo crea la aplicación con sus propias herramientas, si puede generar ficheros.
- Los datos cambian de verdad: abre `data/expenses.json` para comprobarlo. Al terminar, puedes volver a los datos de ejemplo con `npm run seed`, pero perderás todos los gastos que hayas registrado.

## Para seguir

- [Ejercicio: añadir una tool nueva](docs/ejercicio-nueva-tool.md): crea `top_expenses` paso a paso, desde la lógica hasta usarla con la IA.
- [Estructura del código](docs/estructura-del-codigo.md): qué hace cada fichero, cómo se comunica el servidor con la aplicación, las decisiones de diseño y cómo se evita que la IA lea los gastos sin pasar por el servidor.
