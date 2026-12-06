const { z } = require('zod');

const password = z.string().min(8, 'Password must be at least 8 characters').max(72);
const email = z.string().trim().toLowerCase().email('Enter a valid email');
const empty = z.object({}).passthrough();

const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
    email,
    password,
    role: z.enum(['traveller', 'provider'], { message: 'Role must be traveller or provider' }).default('traveller'),
    phone: z.string().trim().max(20).optional(),
  }),
  params: empty,
  query: empty,
});

const loginSchema = z.object({
  body: z.object({
    email,
    password: z.string().min(1, 'Password is required'),
  }),
  params: empty,
  query: empty,
});

const verifyEmailSchema = z.object({
  body: z.object({ otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6 digit code') }),
  params: empty,
  query: empty,
});

const forgotPasswordSchema = z.object({
  body: z.object({ email }),
  params: empty,
  query: empty,
});

const resetPasswordSchema = z.object({
  body: z.object({ password }),
  params: z.object({ token: z.string().min(1) }),
  query: empty,
});

const updateProfileSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(60),
      phone: z.string().trim().max(20),
      avatarUrl: z.string().trim().url('Avatar must be a valid URL').or(z.literal('')),
      preferences: z.object({
        budget: z.number().min(0),
        interests: z.array(z.string().trim().min(1)).max(20),
      }).partial(),
      savedTravellers: z
        .array(
          z.object({
            name: z.string().trim().min(1),
            age: z.number().int().min(0).max(120).optional(),
            relation: z.string().trim().optional(),
          })
        )
        .max(10),
    })
    .partial(),
  params: empty,
  query: empty,
});

const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: password,
  }),
  params: empty,
  query: empty,
});

module.exports = {
  verifyEmailSchema,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
};
