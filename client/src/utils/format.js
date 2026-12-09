// Les prix sont stockés en entiers (FCFA) côté base ; on les formate ici pour l'affichage.
export const formatPrice = (amount) =>
  `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;

// « Tiramisu Oreo, 380 ml » devient « Tiramisu Oreo ».
export const productTitle = (name = '') => name.split(/,\s*(?=\d)/)[0];

export const formatDate = (iso) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

// Traductions des valeurs d'enum Prisma pour l'interface en français.
export const labels = {
  TIRAMISU: 'Tiramisu',
  CHOUX: 'Choux à la crème',
  POT_200ML: 'Pot 200 ml',
  POT_380ML: 'Pot 380 ml',
  BOX_6: 'Boîte de 6',
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  READY: 'Prête',
  DELIVERED: 'Livrée',
  CANCELLED: 'Annulée',
};

export const errorMessage = (err) =>
  err.response?.data?.error || err.response?.data?.message || 'Une erreur est survenue.';
