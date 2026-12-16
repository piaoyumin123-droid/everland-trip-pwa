import type {
  AppSettings,
  BootstrapPayload,
  ChecklistCategory,
  ChronicleEntry,
  ChronicleTag,
  MealComment,
  MealPost,
  MemberId,
  MemberProfile,
  PlaceCandidate,
  PokeStats,
  QuoteSpeaker,
  SharedItem,
  SweetQuote,
} from '../types';
import { demoApi, isDemoMode } from './demoApi';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error((errBody as { error?: string }).error || `请求失败 (${res.status})`);
  }
  return res.json() as Promise<T>;
}

const httpApi = {
  bootstrap: () => request<BootstrapPayload>('/api/bootstrap'),

  updateSettings: (data: Partial<AppSettings>) =>
    request<AppSettings>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  updateMemberProfile: (
    id: MemberId,
    data: Partial<Pick<MemberProfile, 'name' | 'status' | 'status_note'>>
  ) =>
    request<MemberProfile>(`/api/members/${id}/profile`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  updateMemberLocation: (
    id: MemberId,
    data: { lat?: number; lng?: number; city?: string; timezone?: string }
  ) =>
    request<MemberProfile>(`/api/members/${id}/location`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  sendPoke: (fromId: MemberId, message?: string) =>
    request<PokeStats>('/api/pokes', {
      method: 'POST',
      body: JSON.stringify({ fromId, message }),
    }),

  searchPlaces: async (q: string, lat?: number, lng?: number): Promise<PlaceCandidate[]> => {
    const params = new URLSearchParams({ q });
    if (typeof lat === 'number' && typeof lng === 'number') {
      params.set('lat', String(lat));
      params.set('lng', String(lng));
    }
    const data = await request<{ places: PlaceCandidate[] }>(`/api/places/search?${params.toString()}`);
    return data.places;
  },

  createMeal: (data: {
    member_id: MemberId;
    photo_base64: string;
    caption: string;
    place_name: string;
    place_address: string;
    lat: number | null;
    lng: number | null;
  }) =>
    request<MealPost>('/api/meals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteMeal: (id: number) =>
    request<{ ok: boolean }>(`/api/meals/${id}`, { method: 'DELETE' }),

  addComment: (postId: number, memberId: MemberId, content: string) =>
    request<MealComment>(`/api/meals/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ member_id: memberId, content }),
    }),

  deleteComment: (commentId: number) =>
    request<{ ok: boolean }>(`/api/comments/${commentId}`, { method: 'DELETE' }),

  createItem: (data: {
    category: ChecklistCategory;
    title: string;
    note?: string;
    created_by: MemberId;
  }) =>
    request<SharedItem>('/api/items', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateItem: (id: number, data: Partial<Pick<SharedItem, 'completed' | 'title' | 'note'>>) =>
    request<SharedItem>(`/api/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteItem: (id: number) =>
    request<{ ok: boolean }>(`/api/items/${id}`, { method: 'DELETE' }),

  createQuote: (data: { speaker: QuoteSpeaker; content: string }) =>
    request<SweetQuote>('/api/quotes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteQuote: (id: number) =>
    request<{ ok: boolean }>(`/api/quotes/${id}`, { method: 'DELETE' }),

  createChronicle: (data: {
    version: string;
    tag: ChronicleTag;
    event_date: string;
    title: string;
    content: string;
    photo_base64?: string;
    created_by: MemberId;
  }) =>
    request<ChronicleEntry>('/api/chronicles', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateChronicle: (
    id: number,
    data: Partial<{
      version: string;
      tag: ChronicleTag;
      event_date: string;
      title: string;
      content: string;
      photo_base64: string;
      remove_photo: boolean;
    }>
  ) =>
    request<ChronicleEntry>(`/api/chronicles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteChronicle: (id: number) =>
    request<{ ok: boolean }>(`/api/chronicles/${id}`, { method: 'DELETE' }),
};

export const api = isDemoMode ? demoApi : httpApi;
