const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}

interface RequestOptions extends RequestInit {
  token?: string;
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { token, ...fetchOptions } = options;
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...fetchOptions,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Network error');
  }
}

// Auth API
export const authApi = {
  register: (body: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    marketing_emails?: boolean;
    profile?: {
      age?: number;
      gender?: 'male' | 'female';
      weight?: number;
      height?: number;
      activity?: string;
    };
  }) =>
    request<{
      user: User;
      token: string;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<{
      user: User;
      token: string;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMe: (token: string) =>
    request<{ user: User }>('/auth/me', {
      method: 'GET',
      token,
    }),

  updateProfile: (
    token: string,
    body: {
      first_name?: string;
      last_name?: string;
      company?: string;
      address?: string;
      city?: string;
      province?: string;
      country?: string;
      postal_code?: string;
      phone_number?: string;
      marketing_emails?: boolean;
      avatar_url?: string;
      age?: number;
      gender?: 'male' | 'female';
      weight?: number;
      height?: number;
      activity?: string;
    }
  ) =>
    request<User>('/auth/profile', {
      method: 'PUT',
      token,
      body: JSON.stringify(body),
    }),
  
  uploadAvatar: async (token: string, imageFile: File) => {
    const formData = new FormData();
    formData.append('avatar', imageFile);

    const response = await fetch(`${API_URL}/auth/avatar`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Failed to upload avatar');
    }

    const data = await response.json();
    return data as ApiResponse<{ avatar_url: string; user: User }>;
  },
  
  googleLogin: (idToken: string) =>
    request<{
      user: User;
      token: string;
    }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ id_token: idToken }),
    }),

  forgotPassword: (email: string) =>
    request<{ success: boolean; message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (body: { email: string; otp_code: string; new_password: string }) =>
    request<{ success: boolean; message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  verifyOTP: (body: { email: string; otp_code: string }) =>
    request<{ success: boolean; message: string }>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  resendVerification: (email: string) =>
    request<{ success: boolean; message: string }>('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
};

// Food Logs API
export const foodLogsApi = {
  getAll: (token: string, params?: { date?: string; startDate?: string; endDate?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.date) searchParams.set('date', params.date);
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);
    
    const query = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return request<{ foodLogs: FoodLog[]; pagination: { total: number; page: number; pages: number } }>(
      `/food-logs${query}`,
      { method: 'GET', token }
    );
  },

  getToday: (token: string) =>
    request<{ logs: FoodLog[]; totals: NutritionTotals; count: number }>(
      '/food-logs/today',
      { method: 'GET', token }
    ),

  getOne: (token: string, id: number) =>
    request<{ foodLog: FoodLog }>(`/food-logs/${id}`, {
      method: 'GET',
      token,
    }),

  create: (token: string, body: CreateFoodLogInput) =>
    request<{ foodLog: FoodLog }>('/food-logs', {
      method: 'POST',
      token,
      body: JSON.stringify(body),
    }),

  update: (token: string, id: number, body: Partial<CreateFoodLogInput>) =>
    request<{ foodLog: FoodLog }>(`/food-logs/${id}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(body),
    }),

  delete: (token: string, id: number) =>
    request(`/food-logs/${id}`, {
      method: 'DELETE',
      token,
    }),

  getByDateRange: (token: string, startDate: string, endDate: string) => {
    const searchParams = new URLSearchParams();
    searchParams.set('startDate', startDate);
    searchParams.set('endDate', endDate);
    
    const query = `?${searchParams.toString()}`;
    return request<{ foodLogs: FoodLog[]; pagination: { total: number; page: number; pages: number } }>(
      `/food-logs${query}`,
      { method: 'GET', token }
    );
  },

  getInsight: (token: string, id: number) =>
    request<{ insight: string }>(`/food-logs/${id}/insight`, {
      method: 'GET',
      token,
    }),

  getDashboardInsight: (token: string) =>
    request<{ insight: string }>(`/insights/dashboard`, {
      method: 'GET',
      token,
    }),
};

// Detection API
export const detectApi = {
  analyze: async (token: string, imageFile: File) => {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await fetch(`${API_URL}/detect/analyze`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      let errorMessage = 'Failed to analyze image';
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch (e) {
        // Fallback if response is not valid JSON
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    if (data.data && data.data.analysis) {
       // Merge backend nested structure into DetectionResult format
       return {
         ...data,
         data: {
           ...data.data.analysis,
           image_url: data.data.image_url
         }
       } as ApiResponse<DetectionResult>;
    }
    return data as ApiResponse<DetectionResult>;
  },

  reanalyze: async (token: string, foodName: string) => {
    return request<DetectionResult>('/detect/reanalyze', {
      method: 'POST',
      token,
      body: JSON.stringify({ food_name: foodName }),
    });
  },
};

// Gamification API
export const gamificationApi = {
  getStats: (token: string) =>
    request<GamificationStats>('/gamification/stats', {
      method: 'GET',
      token,
    }),

  getCalendar: (token: string, month?: string) => {
    const query = month ? `?month=${month}` : '';
    return request<CalendarData>(`/gamification/calendar${query}`, {
      method: 'GET',
      token,
    });
  },
};

// Types
export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  company?: string;
  address?: string;
  city?: string;
  province?: string;
  country?: string;
  postal_code?: string;
  phone_number?: string;
  marketing_emails: boolean;
  email_verified: boolean;
  google_id?: string;
  age?: number;
  gender?: 'male' | 'female';
  weight?: number;
  height?: number;
  activity?: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  target_bmr?: number;
  target_tdee?: number;
  avatar_url?: string;
  subscription_expires_at?: string | null;
  xp: number;
  level: number;
  coins: number;
  current_streak: number;
  longest_streak: number;
  subscription_tier: 'free' | 'premium';
  created_at: string;
}

export interface Nutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodLog {
  id: number;
  user_id: number;
  image_url?: string;
  food_name: string;
  portion_desc: string;
  log_date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  is_ai_generated: boolean;
  meal_type: 'breakfast' | 'lunch' | 'snack' | 'dinner' | 'late_night';
  ai_insight?: string;
}

export interface NutritionTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface CreateFoodLogInput {
  food_name: string;
  portion_desc: string;
  nutrition: Nutrition;
  image_url?: string;
  is_ai_generated?: boolean;
  log_date?: string;
}

export interface DetectionResult {
  food_name: string;
  portion_desc: string;
  nutrition: Nutrition;
  confidence: 'high' | 'medium' | 'low';
  image_preview: string;
  image_url?: string;
  is_food_or_drink?: boolean;
}

export interface GamificationStats {
  xp: number;
  level: number;
  coins: number;
  xpToNextLevel: number;
  xpProgress: number;
  currentStreak: number;
  longestStreak: number;
}

export interface CalendarDay {
  date: string;
  logsCount: number;
  totalCalories: number;
  goalReached: boolean;
  xpEarned: number;
}

export interface CalendarData {
  month: string;
  days: CalendarDay[];
  tdee: number;
}

// Payment API
export const paymentApi = {
  createOrder: (token: string, plan: 'monthly' | 'semi' | 'annual', paymentMethod: string) =>
    request<{ payment_url: string; order_id: string }>('/payments/create', {
      method: 'POST',
      token,
      body: JSON.stringify({ plan, payment_method: paymentMethod }),
    }),
};
