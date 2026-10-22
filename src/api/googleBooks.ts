import { Book } from '../types/book';

const API_KEY = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY;
const BASE_URL = 'https://www.googleapis.com/books/v1/volumes';

export const searchBooks = async (query: string, startIndex = 0, signal?: AbortSignal): Promise<Book[]> => {
  // 2 karakterden kısa kelimeler için API'yi yorma
  if (query.trim().length < 2) return [];
  const url = `${BASE_URL}?q=${encodeURIComponent(query)}&maxResults=20&startIndex=${startIndex}&printType=books&key=${API_KEY}`;
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Google Books API yanıt vermedi.');

    const data = await response.json();
    if (!data.items) return []; // Sonuç bulunamazsa boş dizi

    return data.items.map((item: any): Book => {
      const info = item.volumeInfo || {};
      
      // Kapak URL'si HTTP gelirse HTTPS'e çevir (Android ağ hatasını önler)
      let thumbnail = info.imageLinks?.thumbnail;
      if (thumbnail && thumbnail.startsWith('http:')) {
        thumbnail = thumbnail.replace('http:', 'https:');
      }

      return {
        id: item.id,
        title: info.title || 'İsimsiz Kitap',
        authors: info.authors || ['Yazar Bilinmiyor'],
        year: info.publishedDate ? info.publishedDate.slice(0, 4) : undefined,
        description: info.description || 'Açıklama bulunmuyor.',
        thumbnail,
      };
    });
  } catch (error: any) {
    // AbortController ile bilerek iptal ettiğimiz istekleri hata olarak sayma
    if (error.name === 'AbortError') {
      console.log('Yeni harf girildiği için eski arama iptal edildi.');
      return [];
    }
    throw error;
  }
};