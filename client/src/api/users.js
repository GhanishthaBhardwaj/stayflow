import client from './client';

export const updateProfile = (data) => client.patch('/users/me', data);
export const changePassword = (data) => client.patch('/users/me/password', data);
