import axiosInstance from "./axiosInstance";

const query = (options, params) => ({ ...options, params: { ...options?.params, ...params } });
const get = async (path, options) => (await axiosInstance.get(path, options)).data;
const post = async (path, body, options) => (await axiosInstance.post(path, body, options)).data;

export const getAtmSession = (options = {}) => get("/atm/session", options);
export const startAtmSession = (options = {}) => post("/atm/session", null, options);
export const verifyAtmCode = (sessionId, demoCode, options = {}) =>
  post("/atm/session/verify", { sessionId, demoCode }, options);
export const endAtmSession = async (sessionId, options = {}) =>
  (await axiosInstance.delete(`/atm/session/${encodeURIComponent(sessionId)}`, options)).data;
export const getAtmBalance = (sessionId, options = {}) =>
  get("/atm/balance", query(options, { sessionId }));
export const withdrawAtmCash = (data, options = {}) => post("/atm/withdraw", data, options);
export const getAtmMiniStatement = (sessionId, options = {}) =>
  get("/atm/mini-statement", query(options, { sessionId }));
export const getAtmHistory = (page = 0, size = 10, options = {}) =>
  get("/atm/history", query(options, { page, size }));
export const getAtmScenarios = (options = {}) => get("/atm/scenarios", options);
export const submitAtmScenario = (id, optionId, options = {}) =>
  post(`/atm/scenarios/${encodeURIComponent(id)}/answer`, { optionId }, options);
export const getAtmStatistics = (options = {}) => get("/atm/statistics", options);
export const getAdminAtmStatistics = (options = {}) => get("/admin/atm/statistics", options);
export const getAdminAtmHistory = (page = 0, size = 10, options = {}) =>
  get("/admin/atm/history", query(options, { page, size }));
