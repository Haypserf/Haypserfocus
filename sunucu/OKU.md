# Eşitleme sunucusu

Cihazların şifreli kayıtlarını buluşturan küçük bir Cloudflare Worker. Ücretsiz plan yeter. Sunucu yalnız şifreli veri görür; anahtar eşitleme kodunun içindedir ve cihazlardan çıkmaz.

## Kurulum (bir kez)

1. <https://dash.cloudflare.com/sign-up> adresinden ücretsiz hesap aç, **Workers & Pages** sayfasında `workers.dev` alt alan adını seç.
2. <https://dash.cloudflare.com/profile/api-tokens> → Create Token → **Edit Cloudflare Workers** şablonuyla anahtar oluştur.
3. Anahtarı depoda Settings → Secrets and variables → Actions altına `CLOUDFLARE_API_TOKEN` adıyla ekle.
4. Actions → **Sunucu** → Run workflow. Sonra `sunucu/` değiştikçe kendiliğinden kurulur.
5. Adres Cloudflare panelinde, `haypserfocus` Worker'ının sayfasındadır: `https://haypserfocus.<adın>.workers.dev`. Herkese açık günlüğe yazılmaz.
6. Haypserfocus → Ayarlar → Eşitleme → "İlk cihaz" bölümüne bu adresi yaz. "Kodu kopyala" ile aldığın kodu öbür cihazlarda "Başka cihazda kurulu" bölümüne yapıştır.

GitHub kullanmadan: bu klasörde `npm install`, `npx wrangler login`, `npx wrangler deploy`.

## Bilmen gerekenler

- Sunucu tek kişiliktir: ilk bağlanan kodu benimser, başka kodu reddeder. Kurduktan sonra ilk cihazı hemen bağla.
- Eşitleme kodunu bilen herkes ayarlarını ve ekran süreni görebilir. Kod kaybolursa kurulu bir cihazdan yeniden kopyalanır; hiçbir cihaz kalmadıysa veriler açılamaz.
- Sıfırlamak için `npx wrangler delete`, sonra yeniden `npx wrangler deploy`. Cihazlarda eşitlemeyi ayırıp yeni kodla bağla.
- Cloudflare içeriği göremez ama cihazların IP adresini ve ne zaman eşitlendiğini görür.
