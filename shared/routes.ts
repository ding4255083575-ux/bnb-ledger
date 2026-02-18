import { z } from 'zod';
import { 
  insertIncomeSchema, income, 
  insertExpenseSchema, expenses, 
  insertExchangeRateSchema, exchangeRates,
  insertOpeningBalanceSchema, openingBalances,
  insertUserSchema, users
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const dateRangeSchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/auth/login' as const,
      input: z.object({
        username: z.string().min(1),
        password: z.string().min(1),
      }),
      responses: {
        200: z.object({
          id: z.number(),
          username: z.string(),
          role: z.string(),
          language: z.string(),
          isActive: z.boolean(),
        }),
        401: errorSchemas.validation,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/auth/logout' as const,
      responses: {
        200: z.object({ ok: z.boolean() }),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/auth/me' as const,
      responses: {
        200: z.object({
          id: z.number(),
          username: z.string(),
          role: z.string(),
          language: z.string(),
          isActive: z.boolean(),
        }).nullable(),
      },
    },
  },
  users: {
    list: {
      method: 'GET' as const,
      path: '/api/users' as const,
      responses: {
        200: z.array(z.object({
          id: z.number(),
          username: z.string(),
          role: z.string(),
          isActive: z.boolean(),
          language: z.string(),
          createdAt: z.string().nullable(),
        })),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/users' as const,
      input: z.object({
        username: z.string().min(1),
        password: z.string().min(4),
        role: z.enum(["ADMIN", "STAFF"]),
        language: z.enum(["es", "zh"]).optional(),
      }),
      responses: {
        201: z.object({ id: z.number(), username: z.string(), role: z.string() }),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/users/:id' as const,
      input: z.object({
        isActive: z.boolean().optional(),
        language: z.enum(["es", "zh"]).optional(),
        password: z.string().min(4).optional(),
        role: z.enum(["ADMIN", "STAFF"]).optional(),
      }),
      responses: {
        200: z.object({ id: z.number(), username: z.string(), role: z.string(), isActive: z.boolean(), language: z.string() }),
        404: errorSchemas.notFound,
      },
    },
  },
  income: {
    list: {
      method: 'GET' as const,
      path: '/api/income' as const,
      input: dateRangeSchema,
      responses: {
        200: z.array(z.custom<typeof income.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/income' as const,
      input: insertIncomeSchema,
      responses: {
        201: z.custom<typeof income.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/income/:id' as const,
      input: insertIncomeSchema.partial(),
      responses: {
        200: z.custom<typeof income.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/income/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  expenses: {
    list: {
      method: 'GET' as const,
      path: '/api/expenses' as const,
      input: dateRangeSchema,
      responses: {
        200: z.array(z.custom<typeof expenses.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/expenses' as const,
      input: insertExpenseSchema,
      responses: {
        201: z.custom<typeof expenses.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/expenses/:id' as const,
      input: insertExpenseSchema.partial(),
      responses: {
        200: z.custom<typeof expenses.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/expenses/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  exchangeRates: {
    list: {
      method: 'GET' as const,
      path: '/api/rates' as const,
      responses: {
        200: z.array(z.custom<typeof exchangeRates.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/rates' as const,
      input: insertExchangeRateSchema,
      responses: {
        201: z.custom<typeof exchangeRates.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/rates/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  openingBalances: {
    list: {
      method: 'GET' as const,
      path: '/api/opening-balances' as const,
      responses: {
        200: z.array(z.custom<typeof openingBalances.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/opening-balances' as const,
      input: insertOpeningBalanceSchema,
      responses: {
        201: z.custom<typeof openingBalances.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/opening-balances/:id' as const,
      input: insertOpeningBalanceSchema.partial(),
      responses: {
        200: z.custom<typeof openingBalances.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  dashboard: {
    stats: {
      method: 'GET' as const,
      path: '/api/stats' as const,
      input: dateRangeSchema,
      responses: {
        200: z.object({
          incomeByCurrency: z.record(z.string(), z.number()),
          expensesByCurrency: z.record(z.string(), z.number()),
          netProfitByCurrency: z.record(z.string(), z.number()),
          balances: z.array(z.object({
            paymentMethod: z.string(),
            usdAmount: z.number(),
            crcAmount: z.number(),
            usdEquivalent: z.number(),
          })),
          usdEquivalentTotal: z.number(),
        }),
      },
    },
  },
};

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
