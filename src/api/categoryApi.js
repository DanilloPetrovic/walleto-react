import apiClient from "./client";

export const createCategory = (payload) =>
  apiClient.post("/api/categories", payload).then((r) => r.data);

export const editCategory = (id, payload) =>
  apiClient.put(`/api/categories/${id}`, payload).then((r) => r.data);

export const deleteCategory = (id, payload) =>
  apiClient
    .delete(`/api/categories/${id}`, { data: payload })
    .then((r) => r.data);

export const getAllCategories = (type) =>
  apiClient
    .get("/api/categories", { params: type ? { for: type } : {} })
    .then((r) => r.data);
