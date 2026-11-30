import { z } from 'zod';

export const createIncidentSchema = z.object({
  title: z
    .string({ required_error: 'O título é obrigatório' })
    .trim()
    .min(3, 'O título deve ter no mínimo 3 caracteres'),
  description: z
    .string({ required_error: 'A descrição é obrigatória' })
    .trim()
    .min(10, 'A descrição deve ter no mínimo 10 caracteres'),
  equipment: z
    .string({ required_error: 'O equipamento é obrigatório' })
    .trim()
    .min(2, 'O equipamento deve ter no mínimo 2 caracteres'),
});

export const changeStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED'], {
    errorMap: () => ({ message: 'Status inválido: use OPEN, IN_PROGRESS ou RESOLVED' }),
  }),
});

// Query string -> valores vazios (`?status=`) equivalem a "não informado".
const emptyToUndefined = (value) => (value === '' ? undefined : value);

export const listIncidentsQuerySchema = z.object({
  page: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ invalid_type_error: 'A página deve ser um número inteiro maior ou igual a 1' })
      .int('A página deve ser um número inteiro maior ou igual a 1')
      .min(1, 'A página deve ser um número inteiro maior ou igual a 1')
      .optional(),
  ),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ invalid_type_error: 'O limite deve ser um número inteiro entre 1 e 50' })
      .int('O limite deve ser um número inteiro entre 1 e 50')
      .min(1, 'O limite deve ser um número inteiro entre 1 e 50')
      .max(50, 'O limite deve ser um número inteiro entre 1 e 50')
      .optional(),
  ),
  search: z.preprocess(
    emptyToUndefined,
    z
      .string({ invalid_type_error: 'A busca deve ser um texto' })
      .trim()
      .max(100, 'A busca deve ter no máximo 100 caracteres')
      .optional(),
  ),
  status: z.preprocess(
    emptyToUndefined,
    z
      .enum(['OPEN', 'IN_PROGRESS', 'RESOLVED'], {
        errorMap: () => ({ message: 'Status inválido: use OPEN, IN_PROGRESS ou RESOLVED' }),
      })
      .optional(),
  ),
});
