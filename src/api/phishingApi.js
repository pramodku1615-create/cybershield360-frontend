import axiosInstance from "./axiosInstance";

// All functions return the existing ApiResponse wrapper.
export const analyzePhishing = async (data, options = {}) => {
  const response = await axiosInstance.post("/phishing/analyze", data, options);
  return response.data;
};

export const getPhishingStatistics = async (options = {}) => {
  const response = await axiosInstance.get("/phishing/statistics", options);
  return response.data;
};

export const getPhishingHistory = async (page = 0, size = 10, options = {}) => {
  const response = await axiosInstance.get("/phishing/history", {
    ...options, params: { page, size },
  });
  return response.data;
};

export const getAdminPhishingStatistics = async (options = {}) => {
  const response = await axiosInstance.get("/admin/phishing/statistics", options);
  return response.data;
};

export const getAdminPhishingHistory = async (page = 0, size = 10, options = {}) => {
  const response = await axiosInstance.get("/admin/phishing/history", {
    ...options, params: { page, size },
  });
  return response.data;
};
