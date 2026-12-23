# Ejercicio: añadir una tool nueva

Vamos a añadir `top_expenses`, que devuelve los N gastos más altos de un rango de fechas.

1. **Lógica de dominio.** En [src/domain.ts](../src/domain.ts), añade una función pura que reciba los gastos, el rango y N, y devuelva los N gastos de mayor importe. No debe saber nada de MCP ni de ficheros.
2. **Test.** En [test/domain.test.ts](../test/domain.test.ts), prueba la función: orden, límite N y rango vacío. Ejecuta `npm test`.
3. **Registrar la tool.** Crea `src/tools/top-expenses.ts` con una función `registerTopExpenses`, copiando la estructura de [src/tools/list-expenses.ts](../src/tools/list-expenses.ts), y llámala desde `createServer`, en [src/server.ts](../src/server.ts):
   - **Nombre**: añádelo a `TOOL_NAMES`, en [src/tools/names.ts](../src/tools/names.ts), y úsalo desde ahí. En minúsculas y con `_`. La especificación solo admite letras ASCII, dígitos, `_`, `-` y `.` (nada de `ñ` ni tildes).
   - **`description`**: escrita para el modelo. Di qué hace, qué devuelve y cuándo usarla. Es lo que más influye en que el modelo la use bien.
   - **`inputSchema`**: con zod, con `.describe()` en cada parámetro (por ejemplo, `limit: z.int().min(1).max(20).default(5)`).
   - **`outputSchema`** y **`annotations`** (`readOnlyHint: true`, porque solo lee).
   - **Handler**: lee los gastos con `repository.getAll()`, llama a tu función y devuelve `success({ ... })`, con importes en euros (`toExpenseOutput`).
   - **Test del servidor**: añade `"top_expenses"` a la lista de tools de [test/server.test.ts](../test/server.test.ts), al final porque va en orden alfabético, y ejecuta `npm test`. Sin ese cambio, el test falla.
4. **Probar.** `npm run build` y `npm run inspector`: la tool nueva debe aparecer en la lista. Llámala con argumentos válidos y con otros que no lo sean.
5. **Usarla.** Reinicia la aplicación (o reconecta el servidor desde `/mcp` en Claude Code) y pregunta: «¿Cuáles han sido mis 3 gastos más caros este mes?».
