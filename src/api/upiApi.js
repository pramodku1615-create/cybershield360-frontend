import axiosInstance from "./axiosInstance";

const query = (options, params) => ({ ...options, params: { ...options?.params, ...params } });
const get = async (url, options) => (await axiosInstance.get(url, options)).data;
const post = async (url, data, options) => (await axiosInstance.post(url, data, options)).data;

export const getUpiAccount = (options = {}) => get("/upi/account", options);
export const startUpiAccount = (options = {}) => post("/upi/account", null, options);
export const getUpiRecipients = (options = {}) => get("/upi/recipients", options);
export const createUpiPayment = (data, options = {}) => post("/upi/payments", data, options);
export const getUpiPayments = (page = 0, size = 10, options = {}) =>
  get("/upi/payments", query(options, { page, size }));
export const getUpiScenarios = (options = {}) => get("/upi/scenarios", options);
export const submitUpiScenario = (id, optionId, options = {}) =>
  post(`/upi/scenarios/${encodeURIComponent(id)}/answer`, { optionId }, options);
export const getUpiStatistics = (options = {}) => get("/upi/statistics", options);
export const getAdminUpiStatistics = (options = {}) => get("/admin/upi/statistics", options);
export const getAdminUpiPayments = (page = 0, size = 10, options = {}) =>
  get("/admin/upi/payments", query(options, { page, size }));
