import axiosInstance from "./axiosInstance";

const BASE = "/encryption";
const get = async (url, options) => (await axiosInstance.get(url, options)).data;

export const getEncryptionAlgorithms = (options = {}) => get(BASE + "/algorithms", options);
export const processEncryption = async (data, options = {}) =>
  (await axiosInstance.post(BASE + "/process", data, options)).data;
export const getEncryptionStatistics = (options = {}) => get(BASE + "/statistics", options);
export const getEncryptionHistory = (page = 0, size = 10, options = {}) =>
  get(BASE + "/history", { ...options, params: { ...options.params, page, size } });
export const getAdminEncryptionStatistics = (options = {}) => get("/admin/encryption/statistics", options);
export const getAdminEncryptionHistory = (page = 0, size = 10, options = {}) =>
  get("/admin/encryption/history", { ...options, params: { ...options.params, page, size } });
