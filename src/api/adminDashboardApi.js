import axiosInstance from "./axiosInstance";

const BASE_URL = "/admin/dashboard";

// Dashboard Overview
export const getDashboardOverview = async (options = {}) => {
  const response = await axiosInstance.get(
    `${BASE_URL}/overview`,
    options
  );

  return response.data;
};

// Recent Users
export const getRecentUsers = async () => {
  const response = await axiosInstance.get(
    `${BASE_URL}/recent-users`
  );

  return response.data;
};

// Login Activity
export const getLoginActivity = async () => {
  const response = await axiosInstance.get(
    `${BASE_URL}/login-activity`
  );

  return response.data;
};

// Security Overview
export const getSecurityOverview = async () => {
  const response = await axiosInstance.get(
    `${BASE_URL}/security`
  );

  return response.data;
};