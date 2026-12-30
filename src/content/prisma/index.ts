import type { ModelPart } from '../../enemies/types';

export interface PrismaDesign { model: ModelPart[]; tint: number }
const lanes = import.meta.glob<Record<string, Record<string, PrismaDesign>>>('./{projections,bosses}-*.ts', { eager: true });
const designs = new Map<string, PrismaDesign>();
for (const lane of Object.values(lanes)) for (const [key, entries] of Object.entries(lane)) {
  if (!/^prisma(Projections|Bosses)[1-3]$/.test(key)) continue;
  for (const [id, design] of Object.entries(entries)) designs.set(id, design);
}
export const prismaDesign = (id: string) => designs.get(id);
