import axiosInstance from "./axiosInstance";

export const getBankingAccount = async (options = {}) =>
  (await axiosInstance.get("/banking/account", options)).data;

export const startBankingAccount = async (options = {}) =>
  (await axiosInstance.post("/banking/account", null, options)).data;

export const createBankingTransaction = async (data, options = {}) =>
  (await axiosInstance.post("/banking/transactions", data, options)).data;

export const getBankingTransactions = async (page = 0, size = 10, options = {}) =>
  (await axiosInstance.get("/banking/transactions", { ...options, params: { page, size } })).data;

export const getBankingStatistics = async (options = {}) =>
  (await axiosInstance.get("/banking/statistics", options)).data;

export const getBankingScenarios = async (options = {}) =>
  (await axiosInstance.get("/banking/scenarios", options)).data;

export const submitBankingScenario = async (id, optionId, options = {}) =>
  (await axiosInstance.post(`/banking/scenarios/${encodeURIComponent(id)}/answer`, { optionId }, options)).data;

export const getAdminBankingStatistics = async (options = {}) =>
  (await axiosInstance.get("/admin/banking/statistics", options)).data;

export const getAdminBankingTransactions = async (page = 0, size = 10, options = {}) =>
  (await axiosInstance.get("/admin/banking/transactions", { ...options, params: { page, size } })).data;
