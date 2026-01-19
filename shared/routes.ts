import { z } from 'zod';
import { 
  insertUserSchema, 
  insertSettingsSchema, 
  loginSchema, 
  registerSchema,
  users, 
  attendance, 
  settings 
} from './schema';

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  conflict: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
export const api = {
  auth: {
    register: {
      method: 'POST' as const,
      path: '/api/auth/register',
      input: registerSchema,
      responses: {
        201: z.object({ user: z.custom<typeof users.$inferSelect>(), token: z.string() }),
        400: errorSchemas.validation,
        409: errorSchemas.conflict,
      },
    },
    login: {
      method: 'POST' as const,
      path: '/api/auth/login',
      input: loginSchema,
      responses: {
        200: z.object({ user: z.custom<typeof users.$inferSelect>(), token: z.string() }),
        401: errorSchemas.unauthorized,
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/auth/me',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    }
  },
  attendance: {
    checkIn: {
      method: 'POST' as const,
      path: '/api/attendance/checkin',
      input: z.object({
        date: z.string().optional(), // YYYY-MM-DD for past dates
        time: z.string().optional(), // HH:mm:ss for past dates
      }).optional(),
      responses: {
        201: z.object({ 
          attendance: z.custom<typeof attendance.$inferSelect>(),
          message: z.string() 
        }),
        400: errorSchemas.validation, // Already checked in
        401: errorSchemas.unauthorized,
      },
    },
    monthStats: {
      method: 'GET' as const,
      path: '/api/attendance/month',
      responses: {
        200: z.object({
          current: z.number(),
          target: z.number(),
          remaining: z.number(),
          compliance: z.enum(["Completed", "Pending"]),
          progressPercentage: z.number(),
        }),
        401: errorSchemas.unauthorized,
      },
    },
    history: {
      method: 'GET' as const,
      path: '/api/attendance/history',
      responses: {
        200: z.object({
          history: z.array(z.custom<typeof attendance.$inferSelect>()),
        }),
        401: errorSchemas.unauthorized,
      },
    }
  },
  settings: {
    get: {
      method: 'GET' as const,
      path: '/api/user/settings',
      responses: {
        200: z.custom<typeof settings.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/user/settings',
      input: insertSettingsSchema.partial(),
      responses: {
        200: z.custom<typeof settings.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    }
  }
};

// ============================================
// HELPER
// ============================================
export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
