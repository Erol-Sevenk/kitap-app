import { Timestamp } from 'firebase/firestore';

export interface Review {
  id: string;
  userId: string;
  username: string;
  userAvatar?: string | null;
  bookId: string;
  bookTitle: string;
  bookAuthors: string;
  bookThumbnail?: string | null;
  rating: number;
  text: string;
  likedBy?: string[]; // Beğenen kullanıcıların kimlikleri
  createdAt?: Timestamp | null;
}
