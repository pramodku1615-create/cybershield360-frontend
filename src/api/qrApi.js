import axiosInstance from "./axiosInstance";

// All functions return the existing ApiResponse wrapper.
export const analyzeQr = async (image, options = {}) => {
  const data = new FormData();
  data.append("image", image);
  // Override the Axios instance's application/json default for FormData.
  const response = await axiosInstance.post("/qr/analyze", data, {
    ...options,
    headers: { ...options.headers, "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const getQrStatistics = async (options = {}) => {
  const response = await axiosInstance.get("/qr/statistics", options);
  return response.data;
};

export const getQrHistory = async (page = 0, size = 10, options = {}) => {
  const response = await axiosInstance.get("/qr/history", {
    ...options, params: { page, size },
  });
  return response.data;
};

export const getAdminQrStatistics = async (options = {}) => {
  const response = await axiosInstance.get("/admin/qr/statistics", options);
  return response.data;
};

export const getAdminQrHistory = async (page = 0, size = 10, options = {}) => {
  const response = await axiosInstance.get("/admin/qr/history", {
    ...options, params: { page, size },
  });
  return response.data;
};
