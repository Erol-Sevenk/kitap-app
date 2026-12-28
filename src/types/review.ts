import { Timestamp } from 'firebase/firestore';

export interface Review {
  id: string;
  userId: string;
  username: string;
  bookId: string;
  bookTitle: string;
  bookAuthors: string;
  bookThumbnail?: string | null;
  rating: number;
  text: string;
  createdAt?: Timestamp | null;
}
