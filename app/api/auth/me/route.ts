import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth/session';
import { Repository } from '@/lib/db/repository';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/response';

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Rider name must be at least 2 characters').max(80).optional(),
  currency: z.string().trim().min(1).max(5).optional(),
  distanceUnit: z.enum(['km', 'miles']).optional(),
  fuelUnit: z.enum(['liters', 'gallons']).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser(req);
    if (!session) {
      return errorResponse('Not authenticated', 401);
    }

    const user = await Repository.findUserById(session.userId);
    if (!user) {
      return errorResponse('User not found', 404);
    }

    const bikes = await Repository.getBikesByUser(session.userId);

    return successResponse({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        currency: user.currency || '₹',
        distanceUnit: user.distanceUnit || 'km',
        fuelUnit: user.fuelUnit || 'liters',
      },
      bikes,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSessionUser(req);
    if (!session) {
      return errorResponse('Not authenticated', 401);
    }

    const body = await req.json();
    const validated = updateProfileSchema.parse(body);
    const updated = await Repository.updateUser(session.userId, validated);

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
