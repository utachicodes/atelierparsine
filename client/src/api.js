import axios from 'axios';

// Une seule instance Axios pour toute l'app : l'URL de base est celle du back.
const baseURL = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api`;
const api = axios.create({ baseURL });

// Intercepteur : avant chaque requête, on ajoute le jeton JWT s'il existe.
// Ainsi les routes protégées reçoivent automatiquement `Authorization: Bearer ...`.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ap_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
