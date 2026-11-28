import { z } from 'zod';

function parseRateValue(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : undefined;
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/%/g, '').trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : undefined;
  }
  return undefined;
}

export function normalizeServiceItemInput(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const obj = raw as Record<string, unknown>;

  const description =
    typeof obj.description === 'string' && obj.description.trim()
      ? obj.description.trim()
      : typeof obj.itemName === 'string'
      ? obj.itemName.trim()
      : '';

  const itemName =
    typeof obj.itemName === 'string' && obj.itemName.trim()
      ? obj.itemName.trim()
      : description;

  const quantity = obj.quantity ?? obj.qty ?? 1;
  const unitPrice = obj.unitPrice ?? obj.price ?? 0;
  const discountAmount = obj.discountAmount ?? obj.discount ?? obj.discount_amount ?? 0;
  const cgstSgstRate =
    parseRateValue(obj.cgstSgstRate ?? obj.cgstSgst ?? obj.gstRate ?? obj.cgst_sgst) ?? 0;
  const cgst = obj.cgst ?? 0;
  const sgst = obj.sgst ?? 0;
  const igst = obj.igst ?? 0;
  const totalPrice = obj.totalPrice ?? obj.amount ?? obj.total ?? 0;
  const customerAmount =
    obj.customerAmount ?? obj.customer_amount ?? totalPrice;

  return {
    ...obj,
    code: typeof obj.code === 'string' ? obj.code.trim() : undefined,
    itemName,
    description: description || itemName,
    quantity,
    unitPrice,
    discountAmount,
    cgstSgstRate,
    cgst,
    sgst,
    igst,
    customerAmount,
    totalPrice,
  };
}

export const serviceItemSchema = z.preprocess(
  normalizeServiceItemInput,
  z.object({
    id: z.string().optional(),
    code: z.string().max(60).optional(),
    itemName: z.string().min(1, 'Item description/name is required'),
    description: z.string().optional(),
    quantity: z.coerce.number().min(0.1, 'Quantity must be greater than 0'),
    unitPrice: z.coerce.number().min(0, 'Unit price cannot be negative'),
    discountAmount: z.coerce.number().min(0, 'Discount cannot be negative').default(0),
    cgstSgstRate: z.coerce.number().min(0, 'GST rate cannot be negative').max(100).default(0),
    cgst: z.coerce.number().min(0, 'CGST cannot be negative').default(0),
    sgst: z.coerce.number().min(0, 'SGST cannot be negative').default(0),
    igst: z.coerce.number().min(0, 'IGST cannot be negative').default(0),
    customerAmount: z.coerce.number().min(0, 'Customer amount cannot be negative').optional(),
    totalPrice: z.coerce.number().min(0, 'Total price cannot be negative'),
    notes: z.string().optional(),
  })
);

export const createServiceSchema = z.object({
  bikeId: z.string().min(1, 'Bike is required'),
  serviceNumber: z.string().min(1, 'Service number is required'),
  serviceDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'),
  odometer: z.coerce.number().min(0, 'Odometer cannot be negative'),
  serviceCenter: z.string().min(1, 'Service center is required'),
  serviceType: z.string().min(1, 'Service type is required'),
  totalCost: z.coerce.number().min(0, 'Total cost cannot be negative'),
  labourCost: z.coerce.number().min(0).default(0),
  partsCost: z.coerce.number().min(0).default(0),
  otherCost: z.coerce.number().min(0).default(0),
  description: z.string().min(1, 'Description is required'),
  notes: z.string().max(1000).optional(),
  items: z.array(serviceItemSchema).default([]),
  nextServiceDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD')
    .optional()
    .or(z.literal('')),
  nextServiceOdometer: z.coerce.number().min(0).optional(),
});

export const updateServiceSchema = createServiceSchema.partial().omit({ bikeId: true });
