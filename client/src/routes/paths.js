export const homePathFor = (role) => {
  if (role === 'provider') return '/partner';
  if (role === 'admin') return '/admin';
  return '/traveller';
};
