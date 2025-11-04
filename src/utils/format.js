export const formatFCFA = (amount) => {
  try {
    return new Intl.NumberFormat('fr-CM', { style: 'currency', currency: 'XAF' }).format(amount);
  } catch {
    return `${Number(amount).toLocaleString('fr-CM')} FCFA`;
  }
};
