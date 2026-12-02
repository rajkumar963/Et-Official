import type { CourseContentDto } from '@et-trader/shared';
import { api } from '@/lib/api-client';

/** Video lessons for free courses or courses the signed-in user has purchased. */
export const coursesApi = {
  content: (productId: string) =>
    api<CourseContentDto>(`/courses/${encodeURIComponent(productId)}/content`),
};
