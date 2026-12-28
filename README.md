# KitapApp

Kitap arama, inceleme yazma ve okuma listesi tutma uygulaması. Afyon Kocatepe Üniversitesi Mobil Programlama dersi dönem projesi olarak geliştirildi.

Kullanıcılar Google Books üzerinden kitap arar, okudukları kitaplara yıldız ve yorum bırakır, diğer kullanıcıların incelemelerini canlı akışta görür.

## Özellikler

- **Hesap:** E-posta ve şifreyle kayıt, giriş, şifre sıfırlama
- **Kimlik doğrulama:** Kayıttan sonra e-postaya gönderilen bağlantıyla adres doğrulanmadan uygulamaya girilemez
- **Ana Sayfa:** Tüm kullanıcıların incelemelerinden oluşan, gerçek zamanlı güncellenen akış; incelemeler kaydırdıkça 10'ar 10'ar yüklenir
- **Keşfet:** Kitap adı, yazar veya ISBN ile arama, Türkçe / Tüm Diller seçeneği, altı hazır kategori
- **Kitap Detayı:** Özet, sayfa sayısı, yayın yılı, yayınevi, ortalama puan ve topluluk incelemeleri
- **İnceleme:** 1-5 yıldız ve isteğe bağlı yorum (en fazla 500 karakter); kullanıcı kendi incelemesini düzenleyebilir ve silebilir, bir kitaba tek inceleme yazabilir
- **Beğeni:** İncelemeler beğenilebilir, beğeni sayısı canlı güncellenir
- **Okuma Listesi:** Okunacak, Okunuyor, Okundu
- **Profil:** Kullanıcı adı ve avatar düzenleme, inceleme ve okuma istatistikleri, puana ve okuma durumuna göre filtreleme

<!--
Görselleri docs/ klasörüne koyup bu satırı ve yorum işaretlerini kaldır.

## Ekran Görüntüleri

| Ana Sayfa | Keşfet | Kitap Detayı | Profil |
| --- | --- | --- | --- |
| ![Ana Sayfa](docs/ana-sayfa.png) | ![Keşfet](docs/kesfet.png) | ![Kitap Detayı](docs/kitap-detay.png) | ![Profil](docs/profil.png) |
-->

## Kullanılan Teknolojiler

| Alan | Teknoloji |
| --- | --- |
| Uygulama | React Native, Expo SDK 58, TypeScript |
| Yönlendirme | Expo Router |
| Kimlik doğrulama | Firebase Authentication (mobilde oturum AsyncStorage ile saklanır) |
| Veritabanı | Cloud Firestore |
| Kitap verisi | Google Books API |

## Kurulum

Node.js 22.13+ (22.x) veya 24.3+ (24.x) gerekir.

**1. Projeyi indir**

```bash
git clone https://github.com/Erol-Sevenk/kitap-app.git
cd kitap-app
npm install
```

**2. Firebase projesini hazırla**

[Firebase Console](https://console.firebase.google.com) üzerinde bir proje oluştur, Authentication bölümünde E-posta/Şifre yöntemini aç, bir Firestore veritabanı oluştur ve aşağıdaki [güvenlik kurallarını](#güvenlik-kuralları) yayınla.

**3. Ortam değişkenlerini tanımla**

Proje klasöründe `.env` adlı bir dosya oluştur:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY=
```

`.env` dosyası Git'e gönderilmez. `EXPO_PUBLIC_` ile başlayan değerler uygulama paketinin içinde görünür; bu yüzden Google Books anahtarı yalnızca Books API ile sınırlandırılmalı, veriler de Firestore kurallarıyla korunmalıdır.

**4. Çalıştır**

```bash
npx expo start -c -w
```

Uygulama ağırlıklı olarak web üzerinde test edildi.

## Proje Yapısı

```text
src/
├── api/
│   ├── googleBooks.ts      Kitap arama ve kitap detayı istekleri
│   ├── profile.ts          Kullanıcı adı ve avatar güncelleme
│   └── reviews.ts          İnceleme dinleme, beğenme ve silme
├── app/                    Ekranlar (Expo Router)
│   ├── (auth)/             Giriş, kayıt ve e-posta doğrulama
│   ├── (tabs)/             Ana Sayfa, Keşfet, Profil
│   ├── book/[id].tsx       Kitap detayı
│   ├── edit-profile.tsx    Profil düzenleme
│   └── write-review.tsx    İnceleme yazma ve düzenleme
├── components/             Ortak bileşenler
├── context/AuthContext.tsx Oturum yönetimi
├── hooks/useDebounce.ts    Arama gecikmesi
├── types/                  TypeScript tipleri
├── utils/
│   ├── authErrors.ts       Firebase hata kodlarının Türkçe karşılıkları
│   └── dialogs.ts          Web ve mobil uyumlu uyarı ve onay pencereleri
└── theme.ts                Renk, boşluk ve yazı boyutları
firebaseConfig.ts           Firebase bağlantısı
```

## Veritabanı

| Yol | İçerik |
| --- | --- |
| `users/{uid}` | Kullanıcı adı, avatar ve kayıt tarihi |
| `users/{uid}/readingList/{bookId}` | Kullanıcının okuma listesi |
| `reviews/{reviewId}` | İncelemeler ve beğenen kullanıcıların kimlikleri (`likedBy`) |

- İncelemeler kitap bilgisini, kullanıcı adını ve avatarı da içerir. Böylece akış, her kart için ayrıca sorgu yapmadan gösterilir. Profil değişince kullanıcının incelemeleri de tek işlemde (batch) güncellenir.
- Okuma listesinde doküman kimliği olarak `bookId` kullanılır. Böylece aynı kitap iki kez eklenemez.

### Güvenlik Kuralları

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Giriş yapmış ve e-posta adresini doğrulamış kullanıcı
    function isVerified() {
      return request.auth != null && request.auth.token.email_verified == true;
    }

    function isValidUsername(name) {
      return name is string && name.size() >= 1 && name.size() <= 20;
    }

    // Puan 1-5 arası tam sayı, yorum en fazla 500 karakter olmalı
    function isValidReview(data) {
      return data.rating is int && data.rating >= 1 && data.rating <= 5
        && data.get('text', '').size() <= 500
        && isValidUsername(data.username);
    }

    // İki inceleme sürümü arasında yalnızca verilen alanlar mı değişti?
    function onlyChanged(fields) {
      return request.resource.data.diff(resource.data).affectedKeys().hasOnly(fields);
    }

    // Kullanıcı beğeni listesine yalnızca kendini ekleyebilir veya çıkarabilir
    function changesOnlyOwnLike() {
      let before = resource.data.get('likedBy', []).toSet();
      let after = request.resource.data.likedBy.toSet();
      return after.difference(before).hasOnly([request.auth.uid])
        && before.difference(after).hasOnly([request.auth.uid]);
    }

    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId
        && isValidUsername(request.resource.data.username);

      match /readingList/{bookId} {
        allow read, write: if isVerified() && request.auth.uid == userId;
      }
    }

    match /reviews/{reviewId} {
      allow read: if isVerified();
      allow create: if isVerified()
        && request.auth.uid == request.resource.data.userId
        && request.resource.data.get('likedBy', []).size() == 0
        && isValidReview(request.resource.data);
      // Sahibi incelemesini düzenler
      allow update: if isVerified()
        && request.auth.uid == resource.data.userId
        && onlyChanged(['rating', 'text', 'username', 'userAvatar'])
        && isValidReview(request.resource.data);
      // Herkes beğenebilir
      allow update: if isVerified() && onlyChanged(['likedBy']) && changesOnlyOwnLike();
      allow delete: if isVerified() && request.auth.uid == resource.data.userId;
    }
  }
}
```

Bu kurallarda yer almayan tüm yollar varsayılan olarak kapalıdır.

## Geliştirilebilecek Yönler

- İncelemelere yorum ekleme
- Galeriden profil fotoğrafı yükleme

## Geliştirici

Erol Şevenk · [GitHub](https://github.com/Erol-Sevenk)
