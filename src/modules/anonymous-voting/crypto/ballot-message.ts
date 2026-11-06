import { utf8 } from './encoding'

// The message blind-signed by the server and verified when the vote is cast: "<electionId>|<ballotId>".
// Must match votium-api src/modules/anonymous-voting/domain/crypto/ballot-message.ts exactly.
export function buildBallotMessage(
  electionId: string,
  ballotId: string,
): Uint8Array {
  return utf8(`${electionId}|${ballotId}`)
}
