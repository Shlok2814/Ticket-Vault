import { ApplicationStatus, OrganiserApplicationDto, UserRole } from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/error.middleware.js';

export class OrganiserService {
  static async submitApplication(
    userId: string,
    organizationName: string,
    contactEmail: string,
    description: string
  ): Promise<OrganiserApplicationDto> {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    if (user.role === UserRole.ORGANISER) {
      throw new AppError('User is already an organiser', 400, 'ALREADY_ORGANISER');
    }

    const existingPending = await prisma.organiserApplication.findFirst({
      where: {
        userId,
        status: ApplicationStatus.PENDING
      }
    });

    if (existingPending) {
      throw new AppError('An application is already pending review', 409, 'APPLICATION_ALREADY_PENDING');
    }

    const application = await prisma.organiserApplication.create({
      data: {
        userId,
        organizationName,
        contactEmail,
        description,
        status: ApplicationStatus.PENDING
      }
    });

    return {
      id: application.id,
      userId: application.userId,
      organizationName: application.organizationName,
      contactEmail: application.contactEmail,
      description: application.description,
      status: application.status,
      createdAt: application.createdAt.toISOString(),
      updatedAt: application.updatedAt.toISOString()
    };
  }

  static async getPendingApplications(): Promise<OrganiserApplicationDto[]> {
    const applications = await prisma.organiserApplication.findMany({
      where: {
        status: ApplicationStatus.PENDING
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    return applications.map((app) => ({
      id: app.id,
      userId: app.userId,
      organizationName: app.organizationName,
      contactEmail: app.contactEmail,
      description: app.description,
      status: app.status,
      user: app.user,
      createdAt: app.createdAt.toISOString(),
      updatedAt: app.updatedAt.toISOString()
    }));
  }

  static async approveApplication(applicationId: string, adminUserId: string): Promise<OrganiserApplicationDto> {
    const application = await prisma.organiserApplication.findUnique({
      where: { id: applicationId }
    });

    if (!application) {
      throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
    }

    if (application.status !== ApplicationStatus.PENDING) {
      throw new AppError('Application is not in pending state', 400, 'APPLICATION_NOT_PENDING');
    }

    const [updatedApp] = await prisma.$transaction([
      prisma.organiserApplication.update({
        where: { id: applicationId },
        data: {
          status: ApplicationStatus.APPROVED,
          reviewedByUserId: adminUserId
        }
      }),
      prisma.user.update({
        where: { id: application.userId },
        data: {
          role: UserRole.ORGANISER
        }
      })
    ]);

    return {
      id: updatedApp.id,
      userId: updatedApp.userId,
      organizationName: updatedApp.organizationName,
      contactEmail: updatedApp.contactEmail,
      description: updatedApp.description,
      status: updatedApp.status,
      createdAt: updatedApp.createdAt.toISOString(),
      updatedAt: updatedApp.updatedAt.toISOString()
    };
  }

  static async rejectApplication(applicationId: string, adminUserId: string): Promise<OrganiserApplicationDto> {
    const application = await prisma.organiserApplication.findUnique({
      where: { id: applicationId }
    });

    if (!application) {
      throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
    }

    if (application.status !== ApplicationStatus.PENDING) {
      throw new AppError('Application is not in pending state', 400, 'APPLICATION_NOT_PENDING');
    }

    const updatedApp = await prisma.organiserApplication.update({
      where: { id: applicationId },
      data: {
        status: ApplicationStatus.REJECTED,
        reviewedByUserId: adminUserId
      }
    });

    return {
      id: updatedApp.id,
      userId: updatedApp.userId,
      organizationName: updatedApp.organizationName,
      contactEmail: updatedApp.contactEmail,
      description: updatedApp.description,
      status: updatedApp.status,
      createdAt: updatedApp.createdAt.toISOString(),
      updatedAt: updatedApp.updatedAt.toISOString()
    };
  }

  static async getUserApplicationStatus(userId: string): Promise<OrganiserApplicationDto | null> {
    const app = await prisma.organiserApplication.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    if (!app) return null;

    return {
      id: app.id,
      userId: app.userId,
      organizationName: app.organizationName,
      contactEmail: app.contactEmail,
      description: app.description,
      status: app.status,
      createdAt: app.createdAt.toISOString(),
      updatedAt: app.updatedAt.toISOString()
    };
  }
}
