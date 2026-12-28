import { Timestamp } from 'firebase/firestore';

export type ReadingStatus = 'want_to_read' | 'reading' | 'completed';

export interface ReadingListItem {
  bookId: string;
  title: string;
  authors: string;
  thumbnail?: string | null;
  status: ReadingStatus;
  updatedAt?: Timestamp | null;
}
