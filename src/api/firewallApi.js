import axiosInstance from "./axiosInstance";

const BASE = "/firewall";
const get = async (url, options) => (await axiosInstance.get(url, options)).data;

export const getFirewallRules = (options = {}) => get(BASE + "/rules", options);
export const getFirewallScenarios = (options = {}) => get(BASE + "/scenarios", options);
export const simulateFirewall = async (data, options = {}) =>
  (await axiosInstance.post(BASE + "/simulate", data, options)).data;
export const getFirewallStatistics = (options = {}) => get(BASE + "/statistics", options);
export const getFirewallHistory = (page = 0, size = 10, options = {}) =>
  get(BASE + "/history", { ...options, params: { ...options.params, page, size } });
export const getAdminFirewallStatistics = (options = {}) => get("/admin/firewall/statistics", options);
export const getAdminFirewallHistory = (page = 0, size = 10, options = {}) =>
  get("/admin/firewall/history", { ...options, params: { ...options.params, page, size } });
