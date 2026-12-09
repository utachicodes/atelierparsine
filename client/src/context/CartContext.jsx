import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);
const emptyCart = { items: [], count: 0, total: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(emptyCart);

  // Le panier est lié au compte : on le recharge à chaque changement d'utilisateur.
  useEffect(() => {
    if (!user) {
      setCart(emptyCart);
      return;
    }
    api.get('/cart').then(({ data }) => setCart(data)).catch(() => setCart(emptyCart));
  }, [user]);

  async function add(productId, quantity = 1) {
    const { data } = await api.post('/cart/items', { productId, quantity });
    setCart(data);
  }

  async function update(productId, quantity) {
    const { data } = await api.put(`/cart/items/${productId}`, { quantity });
    setCart(data);
  }

  async function remove(productId) {
    const { data } = await api.delete(`/cart/items/${productId}`);
    setCart(data);
  }

  async function checkout() {
    const { data } = await api.post('/orders');
    setCart(emptyCart);
    return data;
  }

  const value = useMemo(() => ({ cart, add, update, remove, checkout }), [cart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
