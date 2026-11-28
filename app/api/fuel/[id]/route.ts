import { NextRequest } from 'next/server';
import { requireAuthUser } from '@/lib/auth/session';
import { updateFuelLogSchema } from '@/lib/validations/fuel';
import { Repository } from '@/lib/db/repository';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/response';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireAuthUser(req);
    const { id } = await context.params;
    const log = await Repository.getFuelLogById(id, user.userId);
    if (!log) {
      return errorResponse('Fuel log not found', 404);
    }
    return successResponse(log);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireAuthUser(req);
    const { id } = await context.params;
    const body = await req.json();
    const validated = updateFuelLogSchema.parse(body);

    const existing = await Repository.getFuelLogById(id, user.userId);
    if (!existing) {
      return errorResponse('Fuel log not found or unauthorized', 404);
    }

    const nextOdometer = validated.odometer ?? existing.odometer;
    const nextQty = validated.fuelQuantity ?? existing.fuelQuantity;
    const nextTotal = validated.totalAmount ?? existing.totalAmount;
    const nextFullTank = validated.isFullTank ?? existing.isFullTank;

    const logs = await Repository.getFuelLogs(user.userId, existing.bikeId);
    const earlierLogs = logs.filter((l) => l.id !== id && l.odometer < nextOdometer);
    let distanceSincePrevious: number | null = null;
    let estimatedMileage: number | null = null;
    let costPerKm: number | null = null;

    if (earlierLogs.length > 0) {
      const lastLog = earlierLogs[0];
      distanceSincePrevious = nextOdometer - lastLog.odometer;
      if (nextFullTank && lastLog.isFullTank && distanceSincePrevious > 0 && nextQty > 0) {
        estimatedMileage = Number((distanceSincePrevious / nextQty).toFixed(2));
      }
      if (distanceSincePrevious > 0 && nextTotal > 0) {
        costPerKm = Number((nextTotal / distanceSincePrevious).toFixed(2));
      }
    }

    const updated = await Repository.updateFuelLog(id, user.userId, {
      ...validated,
      distanceSincePrevious,
      estimatedMileage,
      costPerKm,
    });
    if (!updated) {
      return errorResponse('Fuel log not found or unauthorized', 404);
    }
    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const { user } = await requireAuthUser(req);
    const { id } = await context.params;
    const success = await Repository.deleteFuelLog(id, user.userId);
    if (!success) {
      return errorResponse('Fuel log not found or unauthorized', 404);
    }
    return successResponse({ message: 'Fuel log deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
