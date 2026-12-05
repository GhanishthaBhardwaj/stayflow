import client from './client';

export const listWishlist = () => client.get('/wishlist');
export const addToWishlist = (itemType, item) => client.post('/wishlist', { itemType, item });
export const removeFromWishlist = (id) => client.delete(`/wishlist/${id}`);
