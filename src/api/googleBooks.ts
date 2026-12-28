import { Book } from '../types/book';

const API_KEY = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY;
const BASE_URL = 'https://www.googleapis.com/books/v1/volumes';

export type SearchMode = 'all' | 'title' | 'author' | 'isbn' | 'subject';
export type SearchLanguage = 'tr' | 'all';

export interface SearchBooksOptions {
  startIndex?: number;
  mode?: SearchMode;
  language?: SearchLanguage;
  signal?: AbortSignal;
}

const normalizeText = (text: string) =>
  text.toLocaleLowerCase('tr-TR').trim();

const buildQuery = (rawQuery: string, mode: SearchMode): string => {
  const cleaned = rawQuery.trim();
  if (mode === 'title') return `intitle:${cleaned}`;
  if (mode === 'author') return `inauthor:${cleaned}`;
  if (mode === 'isbn') return `isbn:${cleaned.replace(/[-\s]/g, '')}`;
  if (mode === 'subject') return `subject:${cleaned}`;
  return cleaned;
};

const scoreBook = (book: Book, rawQuery: string, mode: SearchMode): number => {
  let score = 0;
  const q = normalizeText(rawQuery);
  const title = normalizeText(book.title);
  const authors = normalizeText(book.authors.join(' '));

  if (mode !== 'subject' && q.length >= 2) {
    if (title === q) score += 100;
    else if (title.startsWith(q)) score += 60;
    else if (title.includes(q)) score += 40;

    if (authors.includes(q)) score += 35;

    // Kelime bazlı eşleşme (örn: "suç ceza" -> "Suç ve Ceza")
    const words = q.split(/\s+/).filter((w) => w.length > 2);
    if (words.length > 1 && words.every((w) => title.includes(w))) {
      score += 45;
    }
  }

  // Eksik meta verili çöp kayıtları aşağı it
  if (book.thumbnail) score += 20;
  if (book.authors[0] !== 'Yazar Bilinmiyor') score += 10;
  if (book.description && book.description !== 'Açıklama bulunmuyor.') score += 5;

  return score;
};

export const searchBooks = async (
  query: string,
  options: SearchBooksOptions = {}
): Promise<Book[]> => {
  const { startIndex = 0, mode = 'all', language = 'tr', signal } = options;

  if (query.trim().length < 2) return [];

  const formattedQuery = buildQuery(query, mode);
  const params = new URLSearchParams({
    q: formattedQuery,
    maxResults: '20',
    startIndex: String(startIndex),
    printType: 'books',
    orderBy: 'relevance',
  });

  if (language === 'tr') {
    params.append('langRestrict', 'tr');
  }
  if (API_KEY) {
    params.append('key', API_KEY);
  }

  const url = `${BASE_URL}?${params.toString()}`;

  try {
    const response = await fetch(url, { signal });

    if (response.status === 429) {
      throw new Error('Arama limiti geçici olarak doldu. Birkaç saniye sonra tekrar dene.');
    }
    if (!response.ok) {
      throw new Error('Kitap servisine şu an ulaşılamıyor. İnternet bağlantını kontrol et.');
    }

    const data = await response.json();
    if (!data.items || !Array.isArray(data.items)) return [];

    const mapped: Book[] = data.items.map((item: any): Book => {
      const info = item.volumeInfo || {};

      let thumbnail =
        info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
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

    // Aynı ID ile gelen tekrarlı kayıtları temizle
    const uniqueBooks = Array.from(
      new Map(mapped.map((book) => [book.id, book])).values()
    );

    // İlk sayfada alaka puanına göre en temiz sonuçları üste al
    if (startIndex === 0) {
      uniqueBooks.sort(
        (a, b) => scoreBook(b, query, mode) - scoreBook(a, query, mode)
      );
    }

    return uniqueBooks;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      return [];
    }
    // Mobilde "Network request failed", tarayıcılarda "Failed to fetch" vb. TypeError gelir
    if (error instanceof TypeError) {
      throw new Error('İnternet bağlantısı yok. Bağlantını kontrol edip tekrar dene.');
    }
    throw error;
  }
};
export interface BookDetail {
  id: string;
  title: string;
  authors: string[];
  description: string;
  pageCount?: number;
  publishedDate?: string;
  publisher?: string;
  categories?: string[];
  thumbnail?: string;
}

const stripHtml = (html: string): string =>
  html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();

export const getBookById = async (
  bookId: string,
  signal?: AbortSignal
): Promise<BookDetail> => {
  const params = new URLSearchParams();
  if (API_KEY) {
    params.append('key', API_KEY);
  }

  const queryString = params.toString();
  const url = `${BASE_URL}/${encodeURIComponent(bookId)}${
    queryString ? `?${queryString}` : ''
  }`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error('Kitap detayları alınamadı.');
  }

  const item = await response.json();
  const info = item.volumeInfo || {};

  let thumbnail =
    info.imageLinks?.medium ||
    info.imageLinks?.thumbnail ||
    info.imageLinks?.smallThumbnail;
  if (thumbnail && thumbnail.startsWith('http:')) {
    thumbnail = thumbnail.replace('http:', 'https:');
  }

  return {
    id: item.id,
    title: info.title || 'İsimsiz Kitap',
    authors: info.authors || ['Yazar Bilinmiyor'],
    description: info.description
      ? stripHtml(info.description)
      : 'Bu kitap için henüz açıklama eklenmemiş.',
    pageCount: info.pageCount,
    publishedDate: info.publishedDate ? info.publishedDate.slice(0, 4) : undefined,
    publisher: info.publisher,
    categories: info.categories,
    thumbnail,
  };
};