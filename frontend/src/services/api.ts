import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

export interface CustomerInput {
  customerID?: string;
  tenure: number;
  PhoneService: string;
  InternetService: string;
  OnlineSecurity: string;
  DeviceProtection: string;
  TechSupport: string;
  StreamingTV: string;
  StreamingMovies: string;
  Contract: string;
  PaperlessBilling: string;
  PaymentMethod: string;
  MonthlyCharges: number;
  TotalCharges: number;
}

export const getHealth = () => api.get('/health').then((r) => r.data);
export const getModelInfo = () => api.get('/model-info').then((r) => r.data);
export const getModelPerformance = () => api.get('/model-performance').then((r) => r.data);
export const getAnalytics = () => api.get('/analytics').then((r) => r.data);
export const getSegments = (k = 4) => api.get(`/segments?k=${k}`).then((r) => r.data);
export const predictCustomer = (payload: CustomerInput) => api.post('/predict', payload).then((r) => r.data);
export const predictBatchCsv = (file: File) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/predict/batch', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then((r) => r.data);
};
export const getPredictions = () => api.get('/predictions').then((r) => r.data);
export const getRecommendations = (priority?: string) =>
  api.get('/recommendations', { params: priority ? { priority } : {} }).then((r) => r.data);
export const getCustomers = (search?: string) =>
  api.get('/customers', { params: search ? { search } : {} }).then((r) => r.data);
export const getDatasetCustomers = (params: { search?: string; churn?: string; page?: number; page_size?: number }) =>
  api.get('/dataset/customers', { params }).then((r) => r.data);

export interface AnalyticsFilters {
  contract?: string;
  internet_service?: string;
  tenure_group?: string;
}

export const getAnalyticsOverview = (params: AnalyticsFilters) =>
  api.get('/analytics/overview', { params }).then((r) => r.data);
export const getChurnByTenure = (params: AnalyticsFilters) =>
  api.get('/analytics/churn-by-tenure', { params }).then((r) => r.data);
export const getChurnByContract = (params: AnalyticsFilters) =>
  api.get('/analytics/churn-by-contract', { params }).then((r) => r.data);
export const getChurnByPayment = (params: AnalyticsFilters) =>
  api.get('/analytics/churn-by-payment', { params }).then((r) => r.data);
export const getChurnByInternet = (params: AnalyticsFilters) =>
  api.get('/analytics/churn-by-internet-service', { params }).then((r) => r.data);
export const getChurnByTechSupport = (params: AnalyticsFilters) =>
  api.get('/analytics/churn-by-tech-support', { params }).then((r) => r.data);
export const getChurnByOnlineSecurity = (params: AnalyticsFilters) =>
  api.get('/analytics/churn-by-online-security', { params }).then((r) => r.data);
export const getChurnByMonthlyCharges = (params: AnalyticsFilters) =>
  api.get('/analytics/churn-by-monthly-charges', { params }).then((r) => r.data);
export const getChurnByPaperlessBilling = (params: AnalyticsFilters) =>
  api.get('/analytics/churn-by-paperless-billing', { params }).then((r) => r.data);
export const getChurnByServiceCount = (params: AnalyticsFilters) =>
  api.get('/analytics/churn-by-service-count', { params }).then((r) => r.data);
export const getBusinessInsights = (params: AnalyticsFilters) =>
  api.get('/analytics/business-insights', { params }).then((r) => r.data);
