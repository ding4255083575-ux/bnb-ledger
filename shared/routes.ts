import { z } from 'zod';
import { 
  insertIncomeSchema, income, 
  insertExpenseSchema, expenses, 
  insertExchangeRateSchema, exchangeRates,
  insertOpeningBalanceSchema, openingBalances 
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

// Query Params Schemas
export const dateRangeSchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});

export const api = {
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
