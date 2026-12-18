import { getHealthStatus } from '../server/geminiHandlers';

export default async function handler(
  _req: unknown,
  res: { status: (code: number) => { json: (data: unknown) => void } }
) {
  res.status(200).json(getHealthStatus());
}
