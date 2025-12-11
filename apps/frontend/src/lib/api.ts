import apiClient from './api-client';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const { data } = await apiClient.post('/auth/login', credentials);
    return data;
  },

  register: async (registerData: RegisterData): Promise<AuthResponse> => {
    const { data } = await apiClient.post('/auth/register', registerData);
    return data;
  },

  getProfile: async () => {
    const { data } = await apiClient.get('/users/me');
    return data;
  },
};

export const batchApi = {
  createBatch: async (name?: string, verticalType: 'THRIFT_CLOTHES' | 'MOTOR_PARTS' = 'THRIFT_CLOTHES') => {
    const { data } = await apiClient.post('/batches', { name, verticalType });
    return data;
  },

  getBatches: async (page: number = 1, limit: number = 20) => {
    const { data } = await apiClient.get('/batches', {
      params: { page, limit },
    });
    return data;
  },

  getBatch: async (id: string) => {
    const { data } = await apiClient.get(`/batches/${id}`);
    return data;
  },

  getBatchProgress: async (id: string) => {
    const { data } = await apiClient.get(`/batches/${id}/progress`);
    return data;
  },

  cancelBatch: async (id: string) => {
    const { data } = await apiClient.post(`/batches/${id}/cancel`);
    return data;
  },

  retryBatch: async (id: string) => {
    const { data } = await apiClient.post(`/batches/${id}/retry`);
    return data;
  },

  deleteBatch: async (id: string) => {
    const { data } = await apiClient.delete(`/batches/${id}`);
    return data;
  },
};

export const imageApi = {
  uploadImages: async (batchId: string, files: File[]) => {
    const formData = new FormData();
    formData.append('batchId', batchId);
    files.forEach((file) => {
      formData.append('files', file);
    });

    const { data } = await apiClient.post('/images/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },

  getImage: async (id: string) => {
    const { data } = await apiClient.get(`/images/${id}`);
    return data;
  },

  deleteImage: async (id: string) => {
    const { data } = await apiClient.delete(`/images/${id}`);
    return data;
  },
};

export const listingApi = {
  getListings: async (page: number = 1, limit: number = 20, status?: string) => {
    const { data } = await apiClient.get('/listings', {
      params: { page, limit, status },
    });
    return data;
  },

  getBatchListings: async (batchId: string) => {
    const { data } = await apiClient.get(`/listings/batch/${batchId}`);
    return data;
  },

  getListing: async (id: string) => {
    const { data } = await apiClient.get(`/listings/${id}`);
    return data;
  },

  createListing: async (listing: any) => {
    const { data } = await apiClient.post('/listings', listing);
    return data;
  },

  createListingBatch: async (listings: any[]) => {
    const { data } = await apiClient.post('/listings/batch', listings);
    return data;
  },

  getListingCsv: async (id: string) => {
    const { data } = await apiClient.get(`/listings/${id}/csv`);
    return data;
  },

  updateListing: async (id: string, updates: any) => {
    const { data } = await apiClient.put(`/listings/${id}`, updates);
    return data;
  },

  approveListing: async (id: string, selectedVariationId?: string) => {
    const { data } = await apiClient.post(`/listings/${id}/approve`, {
      selectedVariationId,
    });
    return data;
  },

  rejectListing: async (id: string) => {
    const { data } = await apiClient.post(`/listings/${id}/reject`);
    return data;
  },

  addSpecific: async (id: string, specific: { name: string; value: string }) => {
    const { data } = await apiClient.post(`/listings/${id}/specifics`, specific);
    return data;
  },

  updateSpecific: async (listingId: string, specificId: string, value: string) => {
    const { data } = await apiClient.put(`/listings/${listingId}/specifics/${specificId}`, {
      value,
    });
    return data;
  },

  deleteSpecific: async (listingId: string, specificId: string) => {
    const { data } = await apiClient.delete(`/listings/${listingId}/specifics/${specificId}`);
    return data;
  },

  deleteListing: async (id: string) => {
    const { data } = await apiClient.delete(`/listings/${id}`);
    return data;
  },

  getVersions: async (id: string) => {
    const { data } = await apiClient.get(`/listings/${id}/versions`);
    return data;
  },

  analyzeListing: async (id: string) => {
    const { data } = await apiClient.post(`/optimization/listings/${id}/analyze`, {
      trigger: 'MANUAL',
      triggerDetails: 'User requested analysis from dashboard',
    });
    return data;
  },
};

export const csvApi = {
  exportListings: async (listingIds: string[]) => {
    const { data } = await apiClient.post('/csv-export', { listingIds });
    return data;
  },

  exportBatch: async (batchId: string) => {
    const { data } = await apiClient.post(`/csv-export/batch/${batchId}`);
    return data;
  },
};

export const jobsApi = {
  getJobs: async (params: { storeId?: string; type?: string; status?: string; limit?: number; offset?: number }) => {
    const { data } = await apiClient.get('/jobs', { params });
    return data;
  },
  getStats: async (storeId: string) => {
    const { data } = await apiClient.get('/jobs/stats', { params: { storeId } });
    return data;
  },
};
