import { revalidateTag } from "next/cache";

export function invalidateUserCache(userId?: string | null) {
  if (userId) {
    revalidateTag(`user-${userId}`, { expire: 0 });
  }
  revalidateTag("users", { expire: 0 });
}

export function invalidateDriveCache() {
  revalidateTag("drives", { expire: 0 });
}

export function invalidateCompanyCache() {
  revalidateTag("companies", { expire: 0 });
  revalidateTag("drives", { expire: 0 });
}

export function invalidateDepartmentCache() {
  revalidateTag("departments", { expire: 0 });
  revalidateTag("drives", { expire: 0 });
  revalidateTag("users", { expire: 0 });
}

export function invalidateQuestionCache() {
  revalidateTag("questions", { expire: 0 });
  revalidateTag("moderation", { expire: 0 });
  revalidateTag("drives", { expire: 0 });
}

export function invalidateResourceCache() {
  revalidateTag("resources", { expire: 0 });
}
