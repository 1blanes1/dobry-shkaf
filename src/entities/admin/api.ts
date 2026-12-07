/** Жалобы, аналитика и интеграции (администратор) */
import { http } from '../../shared/api/http.ts';

export type ComplaintStatus = 'open' | 'resolved' | 'rejected';

export interface Complaint {
  id: number;
  listing_id: number;
  listing_title: string;
  listing_status: string;
  author_id: number;
  author_name: string;
  text: string;
  status: ComplaintStatus;
  resolution: string;
  created_at: string;
  resolved_at: string | null;
}

export interface ComplaintDecisionDto {
  decision: 'resolve' | 'reject';
  comment?: string;
  block_listing?: boolean;
}

export interface Analytics {
  users: number;
  points: number;
  listings_by_status: Record<string, number>;
  exchanges_completed: number;
  exchanges_in_progress: number;
  intakes: number;
  intake_kg: number;
  complaints_open: number;
  eco_mass_kg: number;
  eco_co2_kg: number;
  eco_water_l: number;
  top_points: { point_id: number; name: string; intakes: number; intake_kg: number }[];
}

export interface Integration {
  key: string;
  name: string;
  status: 'ok' | 'warning' | 'error';
  detail: string;
}

export async function createComplaint(listingId: number | string, text: string): Promise<Complaint> {
  return (await http.post<Complaint>(`/listings/${listingId}/complaints`, { text })).data;
}

export async function getComplaints(status: ComplaintStatus): Promise<Complaint[]> {
  return (await http.get<Complaint[]>('/admin/complaints', { params: { status, page_size: 100 } })).data;
}

export async function decideComplaint(complaintId: number, data: ComplaintDecisionDto): Promise<Complaint> {
  return (await http.post<Complaint>(`/admin/complaints/${complaintId}/decision`, data)).data;
}

export async function getAnalytics(): Promise<Analytics> {
  return (await http.get<Analytics>('/admin/analytics')).data;
}

export async function getIntegrations(): Promise<Integration[]> {
  return (await http.get<Integration[]>('/admin/integrations')).data;
}
