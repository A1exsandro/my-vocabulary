import axios from "axios"
import kc from "./keycloak"

const BASE_URL_API = import.meta.env.VITE_BASE_URL_API

export const apiClient = axios.create({
  baseURL: BASE_URL_API,
})

apiClient.interceptors.request.use(async (config) => {
  if (!kc.authenticated) {
    throw new Error("Usuário não autenticado")
  }

  try {
    await kc.updateToken(30)
  } catch (error) {
    kc.login({ redirectUri: window.location.origin })
    return Promise.reject(error)
  }

  if (kc.token) {
    config.headers.Authorization = `Bearer ${kc.token}`
  }

  return config
})
