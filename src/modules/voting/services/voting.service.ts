import { apiClient, publicApiClient } from '@/shared/lib/api'
import { API_ENDPOINTS } from '@/shared/config/constants'
import type { Ballot, SignatureState } from '../types/voting.types'

export async function ballot(id: string): Promise<Ballot> {
  const { data } = await publicApiClient.get<Ballot>(
    `${API_ENDPOINTS.voting.root}/${id}/ballot`,
  )

  return data
}

export async function status(
  id: string,
): Promise<{ state: SignatureState; retryAfter?: string }> {
  const { data } = await apiClient.get<{
    state: SignatureState
    retryAfter?: string
  }>(`${API_ENDPOINTS.voting.root}/${id}/signature/status`)

  return data
}

export async function sign(
  id: string,
  blindedMessage: string,
): Promise<{ blindSignature: string }> {
  const { data } = await apiClient.post<{ blindSignature: string }>(
    `${API_ENDPOINTS.voting.root}/${id}/signature`,
    { blindedMessage },
  )

  return data
}

export async function cast(
  id: string,
  payload: { candidateId: string; nullifier: string; signature: string },
): Promise<{ accepted: boolean; txId: string; recovered: boolean }> {
  const { data } = await publicApiClient.post<{
    accepted: boolean
    txId: string
    recovered: boolean
  }>(`${API_ENDPOINTS.voting.root}/${id}/votes`, payload)

  return data
}

export function reportVoted(id: string): Promise<void> {
  return apiClient.post(`${API_ENDPOINTS.voting.root}/${id}/voted`)
}
