import { randomUUID } from "node:crypto";
import { toIsoDate, type Category, type Expense } from "./domain.js";

type SampleExpense = [daysAgo: number, amountCents: number, category: Category, description: string];

// Dates are relative to today, so the current month always has data for a demo.
const SAMPLES: SampleExpense[] = [
  [0, 1250, "food", "Menú del día"],
  [1, 6743, "food", "Compra semanal en el supermercado"],
  [2, 1520, "transport", "Recarga de la tarjeta de transporte"],
  [4, 3200, "leisure", "Entradas de cine"],
  [5, 2899, "health", "Farmacia"],
  [7, 4510, "home", "Factura del agua"],
  [9, 5820, "food", "Cena con amigos"],
  [12, 6000, "transport", "Gasolina"],
  [15, 7215, "food", "Compra semanal en el supermercado"],
  [18, 1299, "leisure", "Suscripción de streaming"],
  [21, 2350, "other", "Regalo de cumpleaños"],
  [24, 8930, "home", "Factura de la luz"],
  [27, 980, "food", "Desayuno en la cafetería"],
  [30, 4500, "health", "Sesión de fisioterapia"],
  [33, 6388, "food", "Compra semanal en el supermercado"],
  [36, 1520, "transport", "Recarga de la tarjeta de transporte"],
  [40, 2400, "leisure", "Concierto"],
  [44, 3999, "home", "Lámpara para el salón"],
  [48, 5500, "transport", "Revisión del coche"],
  [52, 1675, "food", "Comida para llevar"],
  [56, 1299, "leisure", "Suscripción de streaming"],
  [60, 8410, "home", "Factura de la luz"],
  [65, 2050, "health", "Revisión en el dentista"],
  [70, 7034, "food", "Compra semanal en el supermercado"],
  [76, 1500, "other", "Donación"],
];

export function createSampleExpenses(today: Date): Expense[] {
  return SAMPLES.map(([daysAgo, amountCents, category, description]) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo);
    return { id: randomUUID(), date: toIsoDate(date), amountCents, category, description };
  });
}
