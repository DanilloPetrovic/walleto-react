import apiClient from "./client";

export const createTransaction = (payload) =>
  apiClient.post("/api/transaction", payload).then((r) => r.data);

export const editTransaction = (id, payload) =>
  apiClient.put(`/api/transaction/${id}`, payload).then((r) => r.data);

export const deleteTransaction = (id, payload) =>
  apiClient
    .delete(`/api/transaction/${id}`, { data: payload })
    .then((r) => r.data);

export const listUserTransactions = (userId) =>
  apiClient.get(`/api/transaction/user/${userId}`).then((r) => r.data);

export const getCurrentMoney = (userId) =>
  apiClient.get(`/api/transaction/current-money/${userId}`).then((r) => r.data);

export const getThisMonthIE = (userId) =>
  apiClient.get(`/api/transaction/this-month/${userId}`).then((r) => r.data);

export const getTodayIE = (userId) =>
  apiClient.get(`/api/transaction/this-day/${userId}`).then((r) => r.data);

export const getThisWeekIE = (userId) =>
  apiClient.get(`/api/transaction/this-week/${userId}`).then((r) => r.data);

export const getTopExpenseCategoryThisMonth = (userId) =>
  apiClient.get(`/api/transaction/top-thismonth/${userId}`).then((r) => r.data);

export const getTransactionCategories = (userId) =>
  apiClient.get(`/api/transaction/categories/${userId}`).then((r) => r.data);

export const getCurrencies = () =>
  apiClient.get("/api/transaction/currency").then((r) => r.data);
