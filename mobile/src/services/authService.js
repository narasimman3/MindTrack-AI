import api from '@/services/api';

export async function registerUser({ fullName, email, password }) {
  const response = await api.post('/auth/register', {
    full_name: fullName.trim(),
    email: email.trim().toLowerCase(),
    password,
  });
  return response.data;
}

export async function loginUser({ email, password }) {
  const response = await api.post('/auth/login', {
    email: email.trim().toLowerCase(),
    password,
  });
  return response.data;
}

export async function fetchProfile() {
  const response = await api.get('/auth/profile');
  return response.data;
}
