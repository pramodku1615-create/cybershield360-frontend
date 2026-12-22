import axiosInstance from "./axiosInstance";

const BASE = "/quiz";
const ADMIN = "/admin/quiz";
const get = async (url, options) => (await axiosInstance.get(url, options)).data;
const post = async (url, data, options) => (await axiosInstance.post(url, data, options)).data;
const paged = (page, size, options) => ({ ...options, params: { ...options.params, page, size } });

export const getQuizInfo = (options = {}) => get(BASE + "/info", options);
export const startQuiz = (options = {}) => post(BASE + "/attempts", undefined, options);
export const getQuizAttempt = (id, options = {}) => get(BASE + "/attempts/" + id, options);
export const submitQuiz = (id, data, options = {}) => post(BASE + "/attempts/" + id + "/submit", data, options);
export const getQuizHistory = (page = 0, size = 10, options = {}) => get(BASE + "/history", paged(page, size, options));
export const getQuizStatistics = (options = {}) => get(BASE + "/statistics", options);
export const getQuizLeaderboard = (options = {}) => get(BASE + "/leaderboard", options);

export const getAdminQuizQuestions = (page = 0, size = 10, options = {}) => get(ADMIN + "/questions", paged(page, size, options));
export const createQuizQuestion = (data, options = {}) => post(ADMIN + "/questions", data, options);
export const updateQuizQuestion = async (id, data, options = {}) => (await axiosInstance.put(ADMIN + "/questions/" + id, data, options)).data;
export const updateQuizQuestionStatus = async (id, active, options = {}) => (await axiosInstance.patch(ADMIN + "/questions/" + id + "/status", { active }, options)).data;
export const getAdminQuizStatistics = (options = {}) => get(ADMIN + "/statistics", options);
export const getAdminQuizHistory = (page = 0, size = 10, options = {}) => get(ADMIN + "/history", paged(page, size, options));
