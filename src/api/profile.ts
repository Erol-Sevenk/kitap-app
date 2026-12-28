import { collection, doc, getDocs, query, where, writeBatch } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

// Kullanıcı adı ve avatar incelemelerde de saklandığı için profil ile birlikte
// kullanıcının bütün incelemeleri güncellenir. Batch sayesinde ya hepsi yazılır ya hiçbiri.
export const updateProfile = async (uid: string, username: string, avatar: string | null) => {
  const myReviews = await getDocs(query(collection(db, 'reviews'), where('userId', '==', uid)));

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', uid), { username, avatar }, { merge: true });
  myReviews.forEach((review) => batch.update(review.ref, { username, userAvatar: avatar }));
  await batch.commit();
};
