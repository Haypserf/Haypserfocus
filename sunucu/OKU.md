# Eşitleme sunucusu

Cihazların şifreli kayıtlarını buluşturan küçük bir Cloudflare Worker. Ücretsiz plan yeter. Sunucu yalnız şifreli veri görür; anahtar eşitleme kodunun içindedir ve cihazlardan çıkmaz.

## Kurulum (bir kez)

1. <https://dash.cloudflare.com/sign-up> adresinden ücretsiz hesap aç.
2. Bilgisayara [Node.js](https://nodejs.org) (LTS) kur.
3. Bu klasörde (`sunucu/`) bir terminal aç ve sırayla çalıştır:

```bash
npm install
```

```bash
npx wrangler login
```

```bash
npx wrangler deploy
```

İlk seferde bir `workers.dev` alt alan adı seçmeni ister. Sonunda `https://haypserfocus.<adın>.workers.dev` gibi bir adres yazar.

4. Bir cihazda Haypserfocus → Ayarlar → Eşitleme → "İlk cihaz" bölümüne bu adresi yaz.
5. "Kodu kopyala" ile kodu al, öbür cihazlarda "Başka cihazda kurulu" bölümüne yapıştır.

## Bilmen gerekenler

- Sunucu tek kişiliktir: ilk bağlanan kodu benimser, başka kodu reddeder. Kurduktan sonra ilk cihazı hemen bağla.
- Eşitleme kodunu bilen herkes ayarlarını ve ekran süreni görebilir. Kod kaybolursa kurulu bir cihazdan yeniden kopyalanır; hiçbir cihaz kalmadıysa veriler açılamaz.
- Sıfırlamak için `npx wrangler delete`, sonra yeniden `npx wrangler deploy`. Cihazlarda eşitlemeyi ayırıp yeni kodla bağla.
- Cloudflare içeriği göremez ama cihazların IP adresini ve ne zaman eşitlendiğini görür.
