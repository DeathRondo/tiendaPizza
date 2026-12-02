/**
 * Datos que se guardan solo en el navegador del cliente (localStorage):
 * sus datos de contacto, para no volver a escribirlos, y sus últimos pedidos.
 * Todas las funciones toleran que localStorage no esté disponible.
 */

const CUSTOMER_KEY = "tienda-pizza:cliente";
const RECENT_ORDERS_KEY = "tienda-pizza:pedidos";
const MAX_RECENT_ORDERS = 5;

export type SavedCustomer = {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  address: string;
  addressReference: string;
};

export type RecentOrder = {
  token: string;
  orderId: number;
  total: number;
  createdAt: string;
};

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Modo privado o almacenamiento lleno: simplemente no se guarda.
  }
}

export const loadSavedCustomer = () => read<Partial<SavedCustomer>>(CUSTOMER_KEY);
export const saveCustomer = (customer: SavedCustomer) => write(CUSTOMER_KEY, customer);
export const clearSavedCustomer = () => write(CUSTOMER_KEY, null);

export function loadRecentOrders(): RecentOrder[] {
  const orders = read<RecentOrder[]>(RECENT_ORDERS_KEY);
  return Array.isArray(orders) ? orders : [];
}

export function addRecentOrder(order: RecentOrder) {
  const orders = loadRecentOrders().filter((saved) => saved.token !== order.token);
  write(RECENT_ORDERS_KEY, [order, ...orders].slice(0, MAX_RECENT_ORDERS));
}
