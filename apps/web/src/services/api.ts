import { ApiResponse, HealthCheckData } from '@ticket-booking/shared';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export async function fetchHealth(): Promise<ApiResponse<HealthCheckData>> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`);
    const data: ApiResponse<HealthCheckData> = await response.json();
    return data;
  } catch (error) {
    return {
      success: false,
      data: null,
      error: {
        message: error instanceof Error ? error.message : 'Network error'
      }
    };
  }
}
