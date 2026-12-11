import { db } from "@/lib/db";

export interface TopicCount {
  topic: string;
  count: number;
}

export interface RoundPatternItem {
  roundNumber: number;
  type: string;
  count: number;
}

export async function recomputeCompanyInsights(companyId: string) {
  const drives = await db.drive.findMany({
    where: { companyId },
    include: {
      rounds: {
        orderBy: { roundNumber: "asc" },
        include: {
          questions: {
            where: { status: "APPROVED" },
          },
        },
      },
    },
  });

  const topicMap = new Map<string, number>();
  const roundMap = new Map<string, { roundNumber: number; type: string; count: number }>();

  for (const drive of drives) {
    for (const round of drive.rounds) {
      const key = `${round.roundNumber}:${round.type}`;
      const existing = roundMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        roundMap.set(key, {
          roundNumber: round.roundNumber,
          type: round.type,
          count: 1,
        });
      }

      for (const question of round.questions) {
        for (const rawTag of question.topicTags) {
          const tag = rawTag.trim();
          if (!tag) continue;
          topicMap.set(tag, (topicMap.get(tag) ?? 0) + 1);
        }
      }
    }
  }

  const mostAskedTopics: TopicCount[] = Array.from(topicMap.entries())
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const roundPattern: RoundPatternItem[] = Array.from(roundMap.values()).sort(
    (a, b) => a.roundNumber - b.roundNumber || b.count - a.count
  );

  return db.aiInsight.upsert({
    where: { companyId },
    update: {
      mostAskedTopics: mostAskedTopics as unknown as object[],
      roundPattern: roundPattern as unknown as object[],
      generatedAt: new Date(),
    },
    create: {
      companyId,
      mostAskedTopics: mostAskedTopics as unknown as object[],
      roundPattern: roundPattern as unknown as object[],
    },
  });
}
