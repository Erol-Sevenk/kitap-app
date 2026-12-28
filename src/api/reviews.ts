import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  QueryConstraint,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { Review } from '../types/review';
import { confirmAction, showMessage } from '../utils/dialogs';

// Verilen koşullara uyan incelemeleri canlı dinler, dinlemeyi durduran fonksiyonu döndürür.
export const listenReviews = (
  constraints: QueryConstraint[],
  onData: (reviews: Review[]) => void,
  onError: () => void,
) =>
  onSnapshot(
    query(collection(db, 'reviews'), ...constraints),
    (snapshot) =>
      onData(
        snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<Review, 'id'>),
        })),
      ),
    (error) => {
      console.error('İncelemeler yüklenirken hata:', error);
      onError();
    },
  );

// Beğenmişse beğeniyi geri alır, beğenmemişse ekler
export const toggleLike = async (review: Review, uid: string) => {
  const isLiked = review.likedBy?.includes(uid);
  try {
    await updateDoc(doc(db, 'reviews', review.id), {
      likedBy: isLiked ? arrayRemove(uid) : arrayUnion(uid),
    });
  } catch (error) {
    console.error('Beğeni hatası:', error);
    showMessage('Hata', 'Beğeni kaydedilemedi.');
  }
};

export const confirmDeleteReview = (reviewId: string) =>
  confirmAction({
    title: 'İncelemeyi Sil',
    message: 'Bu incelemeyi silmek istediğine emin misin?',
    confirmText: 'Sil',
    onConfirm: async () => {
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
      } catch (error) {
        console.error('Silme hatası:', error);
        showMessage('Hata', 'İnceleme silinirken bir sorun oluştu.');
      }
    },
  });

// Yeni kaydın sunucu zamanı henüz gelmemişse şu anki zaman kullanılır.
export const toMillis = (timestamp?: Timestamp | null) =>
  timestamp ? timestamp.toMillis() : Date.now();
