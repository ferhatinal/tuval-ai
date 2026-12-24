# TuvalAI — Niyetinle Şekillenen AI-Native Tuval

> **YZM301 — Kısım 2: AI-Native Tuval Web Sayfası**  
> Boş bir tuvalle başlayan ve kullanıcının doğal dildeki niyetleriyle zamanla kişiye özel, canlı bir çalışma alanına dönüşen AI-native web uygulaması.

- **Canlı Demo Linki:** `[Vercel / GitHub Pages URL'ini buraya ekleyin]`
- **Demo Videosu (YouTube):** `[YouTube Liste Dışı video linkini buraya ekleyin]`

---

## Ekran Görüntüleri

### 1. İlk Giriş — Boş Tuval (Z2)
![Boş Tuval](docs/screenshots/empty-canvas.png)

### 2. Niyetlerle Şekillenmiş Dolu Tuval (4+ Kutu, Z3–Z7)
![Dolu Tuval](docs/screenshots/filled-canvas.png)

---

## Mimari ("Decision, Not Generate")

Yapay zekâdan serbest HTML/JavaScript üretip çalıştırmak hem **XSS güvenlik açığı** hem de **test edilemezlik** doğurur. Bunun yerine **TuvalAI**, *"Decision, not generate"* yaklaşımını uygular:

1. Kullanıcı niyetini yazar ya da **Web Speech API** ile sesli olarak söyler.
2. AI motoru (`temperature: 0`, sabit sistem istemi ve JSON şeması) 9 hazır bileşenden birini seçer ve parametrelerini **yapılandırılmış JSON** olarak döndürür.
3. Çıktı, çalışma zamanında **Zod** şemasıyla doğrulanır; şemaya uymayan veya tehlikeli (`javascript:` gibi) bağlantılar içeren çıktılar reddedilir (Z9).
4. Geçerli kutu önce **Önizleme** penceresinde gösterilir ve **"Saklayayım mı?"** sorusu sorulur (Z4).
5. Onaylanan kutu 12 sütunluk sürükle-bırak / boyutlandırılabilir tuvale (`react-grid-layout`) sabitlenir ve kullanıcıya özel `localStorage` alanında kalıcı olarak saklanır (Z5, Z7).

```mermaid
flowchart LR
    U["Kullanıcı Niyeti (Yazı / Ses)"] --> AI["AI Motoru (temperature: 0)\nYerel / Gemini / OpenRouter / Proxy"]
    AI --> ZOD["Zod JSON Şema Doğrulaması\n(XSS & Tip Kontrolü)"]
    ZOD -- Geçersiz --> ERR["Güvenli Hata Mesajı (Z9)"]
    ZOD -- Geçerli --> PREV["Önizleme: Saklayayım mı? (Z4)"]
    PREV -- Hayır --> DISC["İptal (Tuval Değişmez)"]
    PREV -- Evet --> GRID["react-grid-layout Tuvali\n(Pin, Taşı, Boyutlandır, İyileştir)"]
    GRID --> STORE["Kullanıcıya Özel Kalıcılık (localStorage)"]
```

---

## Zorunlu Özellikler (Z1–Z9)

| # | Özellik | Uygulama |
|---|---|---|
| **Z1** | **Giriş (Login)** | Kullanıcı adı (+ isteğe bağlı parola) ile çoklu yerel oturum. Her kullanıcı yalnızca kendi tuvalini görür. |
| **Z2** | **Boş Tuval** | İlk girişte sayfada hiçbir hazır kutu bulunmaz. |
| **Z3** | **Niyetten Kutu** | Yazılı ve sesli (Web Speech API `tr-TR`) niyetten 9 bileşen türünden biri (`countdown`, `todo`, `note`, `clock`, `weather`, `link`, `chart`, `pomodoro`, `habit`) üretilir. |
| **Z4** | **Onay: "Saklayayım mı?"** | Her yeni kutu ve iyileştirme önce önizleme olarak açılır; **Evet** ile sabitlenir, **Hayır** ile kaybolur. |
| **Z5** | **Pin, Taşı, Boyutlandır** | `react-grid-layout` ile sürükle-bırak, köşeden boyutlandırma ve konum kilitleme (pin). |
| **Z6** | **Düzenle ve Sil** | Her kutu doğal dille iyileştirilebilir (ör. *"ilerleme çubuğu ekle"*, *"rengini mor yap"*) veya tek tıkla silinebilir. |
| **Z7** | **Kalıcılık** | Sayfa yenilendiğinde ya da tekrar giriş yapıldığında tüm kutular konum, boyut ve içerikleriyle korunur. |
| **Z8** | **Canlı Yayın** | Vercel (`vercel.json` + `/api/generate`) ve GitHub Pages (`.github/workflows/deploy.yml`) için hazır. |
| **Z9** | **Güvenli Hata Yönetimi** | 15 sn zaman aşımı (`AbortController`), Zod şema reddi, React `ErrorBoundary` ve anlaşılır Türkçe hata bildirimleri. |

---

## Kullanılan Teknolojiler

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Tuval Izgarası:** `react-grid-layout` v3 (`noCompactor` ile serbest konumlandırma)
- **Şema & Güvenlik:** `zod` (katı ayırt edici birlik şeması + `http/https` URL doğrulaması)
- **Canlı Hava Durumu:** Open-Meteo ücretsiz API (anahtar gerektirmez, çevrimdışı yedekli)
- **AI Motorları:**
  - **Yerel Deterministik Motor** (varsayılan, anahtar gerektirmez, anında çalışır)
  - **Google Gemini 2.5 Flash** (BYOK — anahtar yalnızca `localStorage`'da tutulur, repoya girmez)
  - **OpenRouter Ücretsiz Modeller** (`meta-llama/llama-3.3-70b-instruct:free`, BYOK)
  - **Vercel Serverless Proxy** (`api/generate.ts` — `GEMINI_API_KEY` veya `OPENROUTER_API_KEY` ortam değişkeni)
- **Test:** Vitest (Golden Set + Birim Testleri) ve Playwright (E2E + Görsel Snapshot Testi)

### Sorgu Başına Yaklaşık Maliyet

| Sağlayıcı | Model | Yaklaşık Token (Girdi + Çıktı) | Sorgu Başına Maliyet |
|---|---|---|---|
| **Yerel Motor** | Deterministik Kural Motoru | 0 | **\$0** |
| **Google AI Studio** | `gemini-2.5-flash` (Ücretsiz Katman) | ~450 + ~120 token | **\$0** (Ücretli katmanda ~\$0.0001 / sorgu) |
| **OpenRouter** | `llama-3.3-70b-instruct:free` | ~450 + ~120 token | **\$0** |

---

## Kurulum ve Çalıştırma

```bash
# 1. Bağımlılıkları yükle
npm install

# 2. Geliştirme sunucusunu başlat
npm run dev

# 3. Üretim derlemesi al
npm run build
```

### API Anahtarı Güvenliği

- `.env` ve `.env.local` dosyaları `.gitignore` içindedir; **hiçbir API anahtarı repoya commit edilmez.**
- **GitHub Pages (statik yayın):** Kullanıcı sağ üstteki **AI Ayarları** menüsünden kendi Gemini/OpenRouter anahtarını girebilir (yalnızca tarayıcının `localStorage` alanında saklanır) veya anahtarsız **Yerel Deterministik Motor** ile doğrudan kullanabilir.
- **Vercel (önerilen):** Proje ayarlarından `GEMINI_API_KEY` ortam değişkenini ekleyip **Vercel Serverless Proxy** modunu kullanabilirsiniz.

---

## Test Sonuçları (Determinizm, Golden Set ve Görsel Snapshot)

18 Aralık dersindeki *"AI çıktısı kodsa test edilir"* yaklaşımı doğrultusunda 3 katmanlı test uygulanmıştır:

1. **Determinizm:** Tüm LLM çağrılarında `temperature: 0`, sabit model ve sabit şema kullanılır.
2. **Golden Set (`tests/golden.json` — 10 Örnek Niyet):** Her niyet için şema geçerliliği, `type` doğruluğu ve determinizm kontrol edilir.
3. **E2E ve Görsel Snapshot (`e2e/canvas.spec.ts`):** Z1–Z9 kullanıcı akışları doğrulanır ve sabit tuval durumu `toHaveScreenshot` ile piksel düzeyinde karşılaştırılır.

```bash
# Golden Set + İyileştirme + Z9 Güvenlik Testleri (Vitest)
npm test

# E2E + Görsel Snapshot Testleri (Playwright)
npm run test:e2e
```

| Test Paketi | Kapsam | Sonuç |
|---|---|---|
| `tests/golden.test.ts` (Vitest) | 10/10 Golden Set + Determinizm + Z6 İyileştirme + Z9 Hata/XSS Koruması | **17 / 17 Geçti (%100)** |
| `e2e/canvas.spec.ts` (Playwright) | Z1–Z7 Tam Akış + Z9 Hata Yönetimi + Sabit Tuval Görsel Snapshot | **3 / 3 Geçti (%100)** |
