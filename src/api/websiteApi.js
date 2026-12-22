import axiosInstance from "./axiosInstance";

// All functions return the existing ApiResponse wrapper.
export const analyzeWebsite = async (data, options = {}) => {
  const response = await axiosInstance.post("/website/analyze", data, options);
  return response.data;
};

export const getWebsiteStatistics = async (options = {}) => {
  const response = await axiosInstance.get("/website/statistics", options);
  return response.data;
};

export const getWebsiteHistory = async (page = 0, size = 10, options = {}) => {
  const response = await axiosInstance.get("/website/history", {
    ...options, params: { page, size },
  });
  return response.data;
};

export const getAdminWebsiteStatistics = async (options = {}) => {
  const response = await axiosInstance.get("/admin/website/statistics", options);
  return response.data;
};

export const getAdminWebsiteHistory = async (page = 0, size = 10, options = {}) => {
  const response = await axiosInstance.get("/admin/website/history", {
    ...options, params: { page, size },
  });
  return response.data;
};
