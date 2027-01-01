import axios, { AxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000, // Handles Render free-tier cold starts gracefully
});

interface CacheEntry {
  data: any;
  timestamp: number;
}

const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes
const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<any>>();

function buildCacheKey(url: string, params?: Record<string, any>): string {
  if (!params || Object.keys(params).length === 0) return url;
  const sorted = Object.keys(params)
    .sort()
    .reduce<Record<string, any>>((acc, key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        acc[key] = params[key];
      }
      return acc;
    }, {});
  return `${url}?${JSON.stringify(sorted)}`;
}

async function getWithRetry(url: string, config?: AxiosRequestConfig, retries = 2): Promise<any> {
  try {
    const res = await api.get(url, config);
    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    const isTransient = !status || status === 502 || status === 503 || status === 504 || err?.code === 'ECONNABORTED';
    if (retries > 0 && isTransient) {
      const delayMs = retries === 2 ? 1500 : 3000;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return getWithRetry(url, config, retries - 1);
    }
    throw err;
  }
}

export async function cachedGet(
  url: string,
  params?: Record<string, any>,
  ttlMs: number = DEFAULT_TTL_MS
): Promise<any> {
  const key = buildCacheKey(url, params);
  const now = Date.now();
  const cached = responseCache.get(key);
  if (cached && now - cached.timestamp < ttlMs) {
    return cached.data;
  }

  const inFlight = inFlightRequests.get(key);
  if (inFlight) {
    return inFlight;
  }

  const request = getWithRetry(url, params ? { params } : undefined)
    .then((data) => {
      responseCache.set(key, { data, timestamp: Date.now() });
      return data;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, request);
  return request;
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of Array.from(responseCache.keys())) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key);
    }
  }
}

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

// Health & model endpoints (cached 10 minutes — rarely change)
export const getHealth = () => cachedGet('/health', undefined, 10 * 60 * 1000);
export const getModelInfo = () => cachedGet('/model-info', undefined, 10 * 60 * 1000);
export const getModelPerformance = () => cachedGet('/model-performance', undefined, 10 * 60 * 1000);

// Analytics & segmentation (cached 5 minutes)
export const getAnalytics = () => cachedGet('/analytics');
export const getSegments = (k = 4) => cachedGet('/segments', { k });

// Mutation endpoint (invalidates dynamic list caches)
export const predictCustomer = async (payload: CustomerInput) => {
  const data = await api.post('/predict', payload).then((r) => r.data);
  invalidateCache('/predictions');
  invalidateCache('/recommendations');
  invalidateCache('/customers');
  return data;
};

export const predictBatchCsv = (file: File) => {
  const form = new FormData();
  form.append('file', file);
  return api
    .post('/predict/batch', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data);
};

// Dynamic record lists (short 1-minute cache, invalidated after new predictions)
export const getPredictions = () => cachedGet('/predictions', undefined, 60 * 1000);
export const getRecommendations = (priority?: string) =>
  cachedGet('/recommendations', priority ? { priority } : undefined, 60 * 1000);
export const getCustomers = (search?: string) =>
  cachedGet('/customers', search ? { search } : undefined, 60 * 1000);
export const getDatasetCustomers = (params: {
  search?: string;
  churn?: string;
  page?: number;
  page_size?: number;
}) => cachedGet('/dataset/customers', params, 5 * 60 * 1000);

export interface AnalyticsFilters {
  contract?: string;
  internet_service?: string;
  tenure_group?: string;
}

export const getAnalyticsOverview = (params: AnalyticsFilters) =>
  cachedGet('/analytics/overview', params);
export const getChurnByTenure = (params: AnalyticsFilters) =>
  cachedGet('/analytics/churn-by-tenure', params);
export const getChurnByContract = (params: AnalyticsFilters) =>
  cachedGet('/analytics/churn-by-contract', params);
export const getChurnByPayment = (params: AnalyticsFilters) =>
  cachedGet('/analytics/churn-by-payment', params);
export const getChurnByInternet = (params: AnalyticsFilters) =>
  cachedGet('/analytics/churn-by-internet-service', params);
export const getChurnByTechSupport = (params: AnalyticsFilters) =>
  cachedGet('/analytics/churn-by-tech-support', params);
export const getChurnByOnlineSecurity = (params: AnalyticsFilters) =>
  cachedGet('/analytics/churn-by-online-security', params);
export const getChurnByMonthlyCharges = (params: AnalyticsFilters) =>
  cachedGet('/analytics/churn-by-monthly-charges', params);
export const getChurnByPaperlessBilling = (params: AnalyticsFilters) =>
  cachedGet('/analytics/churn-by-paperless-billing', params);
export const getChurnByServiceCount = (params: AnalyticsFilters) =>
  cachedGet('/analytics/churn-by-service-count', params);
export const getBusinessInsights = (params: AnalyticsFilters) =>
  cachedGet('/analytics/business-insights', params);
