import { apiFetch } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/api.types";
import type {
  CommunityRecommendation,
  TopicRecommendation,
  WriterRecommendation,
} from "./recommendations.types";

const DEFAULT_SOURCE =
  process.env.NEXT_PUBLIC_API_SOURCE === "mock" ? "mock" : "backend";

/**
 * Mengambil rekomendasi topik populer (GET /proxy/topics/recommendations).
 */
export async function getTopicRecommendations(): Promise<
  ApiEnvelope<TopicRecommendation[]>
> {
  return apiFetch<TopicRecommendation[]>("/proxy/topics/recommendations", {
    method: "GET",
    source: DEFAULT_SOURCE,
  });
}

/**
 * Mengambil rekomendasi penulis terpopuler (GET /proxy/profiles/recommendations).
 */
export async function getWriterRecommendations(): Promise<
  ApiEnvelope<WriterRecommendation[]>
> {
  return apiFetch<WriterRecommendation[]>("/proxy/profiles/recommendations", {
    method: "GET",
    source: DEFAULT_SOURCE,
  });
}

/**
 * Mengambil rekomendasi komunitas aktif (GET /proxy/communities/recommendations).
 */
export async function getCommunityRecommendations(): Promise<
  ApiEnvelope<CommunityRecommendation[]>
> {
  return apiFetch<CommunityRecommendation[]>(
    "/proxy/communities/recommendations",
    {
      method: "GET",
      source: DEFAULT_SOURCE,
    }
  );
}

/**
 * Kumpulan fungsi klien API untuk mengambil data rekomendasi topik, penulis, dan komunitas.
 */
export const recommendationsApi = {
  getTopicRecommendations,
  getWriterRecommendations,
  getCommunityRecommendations,
};

