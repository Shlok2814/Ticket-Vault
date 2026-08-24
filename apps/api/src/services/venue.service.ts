import {
  VenueDto,
  SeatLayoutDto,
  CreateVenueInput,
  CreateSeatLayoutInput,
  DuplicateLayoutInput,
  SeatCategory
} from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/error.middleware.js';

export class VenueService {
  static async listVenues(): Promise<VenueDto[]> {
    const venues = await prisma.venue.findMany({
      include: {
        seatLayouts: {
          select: {
            id: true,
            venueId: true,
            name: true,
            totalCapacity: true,
            createdAt: true,
            updatedAt: true
          }
        }
      },
      orderBy: { name: 'asc' }
    });

    return venues.map((v) => ({
      id: v.id,
      name: v.name,
      address: v.address,
      city: v.city,
      latitude: v.latitude,
      longitude: v.longitude,
      totalRows: v.totalRows,
      totalCols: v.totalCols,
      seatLayouts: v.seatLayouts.map((l) => ({
        id: l.id,
        venueId: l.venueId,
        name: l.name,
        totalCapacity: l.totalCapacity,
        createdAt: l.createdAt.toISOString(),
        updatedAt: l.updatedAt.toISOString()
      })),
      createdAt: v.createdAt.toISOString(),
      updatedAt: v.updatedAt.toISOString()
    }));
  }

  static async getVenueById(id: string): Promise<VenueDto> {
    const venue = await prisma.venue.findUnique({
      where: { id },
      include: {
        seatLayouts: {
          include: {
            seats: {
              orderBy: [{ gridRow: 'asc' }, { gridCol: 'asc' }]
            }
          }
        }
      }
    });

    if (!venue) {
      throw new AppError('Venue not found', 404, 'VENUE_NOT_FOUND');
    }

    return {
      id: venue.id,
      name: venue.name,
      address: venue.address,
      city: venue.city,
      latitude: venue.latitude,
      longitude: venue.longitude,
      totalRows: venue.totalRows,
      totalCols: venue.totalCols,
      seatLayouts: venue.seatLayouts.map((l) => ({
        id: l.id,
        venueId: l.venueId,
        name: l.name,
        totalCapacity: l.totalCapacity,
        seats: l.seats.map((s) => ({
          id: s.id,
          rowLabel: s.rowLabel,
          seatNumber: s.seatNumber,
          gridRow: s.gridRow,
          gridCol: s.gridCol,
          coordX: s.coordX,
          coordY: s.coordY,
          category: s.category as SeatCategory,
          isAccessible: s.isAccessible
        })),
        createdAt: l.createdAt.toISOString(),
        updatedAt: l.updatedAt.toISOString()
      })),
      createdAt: venue.createdAt.toISOString(),
      updatedAt: venue.updatedAt.toISOString()
    };
  }

  static async createVenue(input: CreateVenueInput): Promise<VenueDto> {
    const venue = await prisma.venue.create({
      data: {
        name: input.name,
        address: input.address,
        city: input.city,
        latitude: input.latitude,
        longitude: input.longitude,
        totalRows: input.totalRows,
        totalCols: input.totalCols
      }
    });

    return {
      id: venue.id,
      name: venue.name,
      address: venue.address,
      city: venue.city,
      latitude: venue.latitude,
      longitude: venue.longitude,
      totalRows: venue.totalRows,
      totalCols: venue.totalCols,
      createdAt: venue.createdAt.toISOString(),
      updatedAt: venue.updatedAt.toISOString()
    };
  }

  static async createSeatLayout(venueId: string, input: CreateSeatLayoutInput): Promise<SeatLayoutDto> {
    const venue = await prisma.venue.findUnique({
      where: { id: venueId }
    });

    if (!venue) {
      throw new AppError('Venue not found', 404, 'VENUE_NOT_FOUND');
    }

    const layout = await prisma.$transaction(async (tx) => {
      const createdLayout = await tx.seatLayout.create({
        data: {
          venueId,
          name: input.name,
          totalCapacity: input.seats.length
        }
      });

      const seatInsertData = input.seats.map((s) => ({
        seatLayoutId: createdLayout.id,
        rowLabel: s.rowLabel,
        seatNumber: s.seatNumber,
        gridRow: s.gridRow,
        gridCol: s.gridCol,
        coordX: s.coordX,
        coordY: s.coordY,
        category: s.category,
        isAccessible: s.isAccessible
      }));

      await tx.seat.createMany({
        data: seatInsertData
      });

      return tx.seatLayout.findUniqueOrThrow({
        where: { id: createdLayout.id },
        include: {
          seats: {
            orderBy: [{ gridRow: 'asc' }, { gridCol: 'asc' }]
          }
        }
      });
    });

    return {
      id: layout.id,
      venueId: layout.venueId,
      name: layout.name,
      totalCapacity: layout.totalCapacity,
      seats: layout.seats.map((s) => ({
        id: s.id,
        rowLabel: s.rowLabel,
        seatNumber: s.seatNumber,
        gridRow: s.gridRow,
        gridCol: s.gridCol,
        coordX: s.coordX,
        coordY: s.coordY,
        category: s.category as SeatCategory,
        isAccessible: s.isAccessible
      })),
      createdAt: layout.createdAt.toISOString(),
      updatedAt: layout.updatedAt.toISOString()
    };
  }

  static async getLayoutById(id: string): Promise<SeatLayoutDto> {
    const layout = await prisma.seatLayout.findUnique({
      where: { id },
      include: {
        seats: {
          orderBy: [{ gridRow: 'asc' }, { gridCol: 'asc' }]
        }
      }
    });

    if (!layout) {
      throw new AppError('Seat layout not found', 404, 'LAYOUT_NOT_FOUND');
    }

    return {
      id: layout.id,
      venueId: layout.venueId,
      name: layout.name,
      totalCapacity: layout.totalCapacity,
      seats: layout.seats.map((s) => ({
        id: s.id,
        rowLabel: s.rowLabel,
        seatNumber: s.seatNumber,
        gridRow: s.gridRow,
        gridCol: s.gridCol,
        coordX: s.coordX,
        coordY: s.coordY,
        category: s.category as SeatCategory,
        isAccessible: s.isAccessible
      })),
      createdAt: layout.createdAt.toISOString(),
      updatedAt: layout.updatedAt.toISOString()
    };
  }

  static async duplicateLayout(sourceLayoutId: string, input: DuplicateLayoutInput): Promise<SeatLayoutDto> {
    const sourceLayout = await prisma.seatLayout.findUnique({
      where: { id: sourceLayoutId },
      include: { seats: true }
    });

    if (!sourceLayout) {
      throw new AppError('Source layout not found', 404, 'LAYOUT_NOT_FOUND');
    }

    const targetVenueId = input.targetVenueId || sourceLayout.venueId;
    const targetVenue = await prisma.venue.findUnique({
      where: { id: targetVenueId }
    });

    if (!targetVenue) {
      throw new AppError('Target venue not found', 404, 'VENUE_NOT_FOUND');
    }

    const cloned = await prisma.$transaction(async (tx) => {
      const newLayout = await tx.seatLayout.create({
        data: {
          venueId: targetVenueId,
          name: input.name,
          totalCapacity: sourceLayout.seats.length
        }
      });

      const clonedSeats = sourceLayout.seats.map((s) => ({
        seatLayoutId: newLayout.id,
        rowLabel: s.rowLabel,
        seatNumber: s.seatNumber,
        gridRow: s.gridRow,
        gridCol: s.gridCol,
        coordX: s.coordX,
        coordY: s.coordY,
        category: s.category,
        isAccessible: s.isAccessible
      }));

      await tx.seat.createMany({
        data: clonedSeats
      });

      return tx.seatLayout.findUniqueOrThrow({
        where: { id: newLayout.id },
        include: {
          seats: {
            orderBy: [{ gridRow: 'asc' }, { gridCol: 'asc' }]
          }
        }
      });
    });

    return {
      id: cloned.id,
      venueId: cloned.venueId,
      name: cloned.name,
      totalCapacity: cloned.totalCapacity,
      seats: cloned.seats.map((s) => ({
        id: s.id,
        rowLabel: s.rowLabel,
        seatNumber: s.seatNumber,
        gridRow: s.gridRow,
        gridCol: s.gridCol,
        coordX: s.coordX,
        coordY: s.coordY,
        category: s.category as SeatCategory,
        isAccessible: s.isAccessible
      })),
      createdAt: cloned.createdAt.toISOString(),
      updatedAt: cloned.updatedAt.toISOString()
    };
  }

  static async deleteLayout(id: string): Promise<void> {
    const layout = await prisma.seatLayout.findUnique({
      where: { id },
      include: {
        shows: {
          select: { id: true }
        }
      }
    });

    if (!layout) {
      throw new AppError('Layout not found', 404, 'LAYOUT_NOT_FOUND');
    }

    if (layout.shows.length > 0) {
      throw new AppError('Cannot delete layout that is associated with active shows', 400, 'LAYOUT_IN_USE');
    }

    await prisma.seatLayout.delete({
      where: { id }
    });
  }
}
