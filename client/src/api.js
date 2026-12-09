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

// Les libellés en base utilisent encore « — » : on les remplace par une virgule.
const clean = (v) => {
  if (typeof v === 'string') return v.replace(/\s+—\s+/g, ', ').replace(/—/g, ', ');
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]));
  return v;
};
api.interceptors.response.use((res) => ({ ...res, data: clean(res.data) }));

export default api;
