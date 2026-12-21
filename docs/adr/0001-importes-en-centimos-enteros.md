# Importes en céntimos enteros

Los importes se guardan y se suman como céntimos enteros (`amountCents`), porque la aritmética de coma flotante produce totales inexactos (`0.1 + 0.2 = 0.30000000000000004`). En la interfaz de las tools MCP los importes siguen expresándose en euros, con dos decimales como máximo, y la conversión se hace solo en esa frontera. Así, el modelo trabaja con la unidad que usa el usuario y el dominio nunca maneja decimales.

## Opciones consideradas

- **Euros como número en el JSON y conversión a céntimos solo al sumar**: el fichero se lee mejor, pero los decimales llegan hasta el dominio y es fácil que alguien sume en coma flotante sin darse cuenta.
- **Céntimos también en la interfaz de las tools**: sin conversiones, pero el modelo tendría que traducir "12 €" a `1200`, y un error suyo daría importes cien veces menores sin que nada fallara.
