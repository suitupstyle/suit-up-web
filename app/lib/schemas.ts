// lib/schemas.ts
import { z } from 'zod';

export const ImageSchema = z.object({
  data: z.string().refine((val) => val.startsWith('data:image/'), {
    message: 'Debe ser una imagen en formato Base64',
  }),
  type: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  // Photos are resized to 1920 px before upload; 4 MB each keeps two inside the API's 10 MB body limit
  size: z.number().max(4 * 1024 * 1024, 'The image is larger than 4MB'),
});

export const UploadSchema = z.object({
  frontImage: ImageSchema,
  sideImage: ImageSchema,
});

export const UUIDSchema = z.string().uuid();

export const UserSchema = z
  .object({
    full_name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(50, 'Name too long'),
    email: z.string().email('Invalid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Must contain at least one number'),
    confirmPassword: z.string(),
    is_admin: z.boolean().default(false).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

export const LoginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const PreOrderSchema = z.object({
  gender: z.enum(['male', 'female']),
  // Same limits as the API and 3DLOOK: whole cm 150-220, kg 30-200
  height: z.coerce
    .number()
    .int('Height must be a whole number of cm')
    .min(150, 'Height must be at least 150 cm')
    .max(220, 'Height must be at most 220 cm'),
  weight: z.coerce
    .number()
    .min(30, 'Weight must be at least 30 kg')
    .max(200, 'Weight must be at most 200 kg'),
})