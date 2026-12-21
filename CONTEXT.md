# Gastos personales

Registro de los gastos de una persona, que un asistente de IA consulta y modifica a través de un servidor MCP. El glosario usa términos en castellano; entre paréntesis va el nombre que reciben en el código.

## Lenguaje

**Gasto** (`Expense`):
Un pago realizado en una fecha concreta, con su importe, su categoría y una descripción.
_Evitar_: movimiento, transacción, cargo

**Importe** (`amount`):
Cantidad de un gasto en euros: siempre mayor que cero y con céntimos como máxima precisión.
_Evitar_: precio, coste, cantidad

**Categoría** (`Category`):
Clasificación de un gasto dentro de una lista cerrada: comida (`food`), transporte (`transport`), ocio (`leisure`), hogar (`home`), salud (`health`) y otros (`other`).
_Evitar_: tipo, etiqueta

**Fecha del gasto** (`date`):
Día natural en que se hizo el gasto, sin hora ni zona horaria, interpretado según el calendario local del usuario.
_Evitar_: fecha de registro

**Rango de fechas** (`from`, `to`):
Intervalo de días que incluye ambos extremos y que sirve para seleccionar gastos.
_Evitar_: periodo

**Resumen por categoría** (`CategorySummary`):
Total de los importes de cada categoría dentro de un rango de fechas.
_Evitar_: informe, estadística
