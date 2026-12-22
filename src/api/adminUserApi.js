import axiosInstance from "./axiosInstance";

const BASE_URL = "/admin/users";

// Get all users
export const getAllUsers = async ({
  keyword = "",
  role = "",
  active,
  accountLocked,
  page = 0,
  size = 10,
  sort = "createdAt,desc",
} = {}) => {
  const params = { page, size, sort };

  if (keyword.trim()) {
    params.keyword = keyword.trim();
  }

  if (role && role !== "ALL") {
    params.role = role;
  }

  if (typeof active === "boolean") {
    params.active = active;
  }

  if (typeof accountLocked === "boolean") {
    params.accountLocked = accountLocked;
  }

  const response = await axiosInstance.get(BASE_URL, {
    params,
  });

  return response.data;
};

// Get user by ID
export const getUserById = async (id) => {
  const response = await axiosInstance.get(
    `${BASE_URL}/${id}`
  );

  return response.data;
};

// Create user
export const createUser = async (data) => {
  const response = await axiosInstance.post(
    BASE_URL,
    data
  );

  return response.data;
};

// Update user
export const updateUser = async (id, data) => {
  const response = await axiosInstance.put(
    `${BASE_URL}/${id}`,
    data
  );

  return response.data;
};

// Delete user
export const deleteUser = async (id) => {
  const response = await axiosInstance.delete(
    `${BASE_URL}/${id}`
  );

  return response.data;
};

// Update account status
export const updateUserStatus = async (id, active) => {
  const response = await axiosInstance.patch(
    `${BASE_URL}/${id}/status`,
    { active }
  );

  return response.data;
};

// Update user role
export const updateUserRole = async (id, role) => {
  const response = await axiosInstance.patch(
    `${BASE_URL}/${id}/role`,
    { role }
  );

  return response.data;
};

// Lock account
export const lockUser = async (id) => {
  const response = await axiosInstance.patch(
    `${BASE_URL}/${id}/lock`
  );

  return response.data;
};

// Unlock account
export const unlockUser = async (id) => {
  const response = await axiosInstance.patch(
    `${BASE_URL}/${id}/unlock`
  );

  return response.data;
};

// Reset password
export const resetUserPassword = async (id, newPassword) => {
  const response = await axiosInstance.patch(
    `${BASE_URL}/${id}/reset-password`,
    { newPassword }
  );

  return response.data;
};

// Get user statistics
export const getUserStatistics = async () => {
  const response = await axiosInstance.get(
    `${BASE_URL}/statistics`
  );

  return response.data;
};