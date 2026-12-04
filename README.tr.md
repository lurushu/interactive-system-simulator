# İnteraktif Sistem Mimarisi Simülatörü

[English](./README.md)

![Demo](./docs/demo.gif)

Backend sistemlerinin yapı taşlarını tarayıcıda adım adım izleyebileceğiniz etkileşimli bir oyun alanı. Her modül küçük
ve deterministik bir simülasyondur: trafiği değiştirin, bir sunucuyu çökertin, algoritmayı değiştirin ve sonucu Canvas
sahnesinde, canlı metrikler ve olay günlüğüyle birlikte izleyin. Arayüz **Türkçe ve İngilizce** olarak kullanılabilir.

React 19, TypeScript, Tailwind CSS v4, Zustand, Vite ve Vitest ile yazıldı. Animasyon veya grafik kütüphanesi yok:
simülasyon mantığı saf TypeScript, sahne doğrudan 2D canvas üzerine çizilir.

## Modüller

| Modül | Neyi inceleyebilirsiniz |
|---|---|
| **Load Balancer** | Round Robin, Least Connections, IP Hash ve Weighted Round Robin; sunucu çökmesi, ağırlık, kuyruk ve reddedilen istekler. |
| **Rate Limiter** | Token Bucket, Leaky Bucket, Fixed Window ve Sliding Window; ani yük, sabit pencere sınır sorunu, DDoS benzeri yük. |
| **B-Tree Index** | Ekleme, silme ve arama için **adım adım iz** (oynat, duraklat, ileri-geri): bölünme, ödünç alma, birleştirme, kök büyümesi ve küçülmesi. |
| **Consistent Hashing** | Sanal düğümlü 0–359° hash çemberi; sunucu eklenince/çıkarılınca yalnızca komşu anahtarlar taşınır. Düz `hash mod N`'in kaç anahtar taşıyacağını da gösterir. |
| **Cache (LRU / LFU)** | Hit ve miss'li cache-aside akışı, tahliye sırası ve erişim sayaçları, hit oranı ve gecikme; LRU'nun zayıflığını gösteren tarama. |
| **Circuit Breaker** | Kayan çağrı penceresi üzerinden Closed → Open → Half-Open geçişleri; açıkken hızlı red, deneme istekleri ve backend düzelince toparlanma. |
| **Raft Consensus** | Rastgele zaman aşımlı lider seçimi, heartbeat, dönem (term) değişimi, çökme ve paket kaybı; çoğunlukla commit eden log çoğaltma. |
| **Bloom Filter** | `k` hash fonksiyonlu bit dizisi; yanlış pozitifler, doygunluk, ölçülen ve kuramsal yanlış pozitif oranı, ideal `k`. |
| **Message Queue** | Kafka tarzı partition ve consumer group: lag, geri basınç, sıcak anahtar, boşta tüketici ve tüketici çökünce rebalance. |
| **DB Replication** | Async, semi-sync ve sync replikasyon: replikasyon gecikmesi, replikadan bayat okuma, failover ve yol açtığı veri kaybı. |
| **Quorum & CAP** | `N=5` düğümde ayarlanabilir `W`/`R` ve ağ bölünmesi: `R + W > N` kuralı, CP (reddet) ve AP (split-brain) davranışı, iyileşince yakınsama. |
| **LSM-Tree** | Memtable → SSTable flush'ları ve leveled/tiered compaction: yazma, okuma ve alan yükseltgemesi, bloom filter ve compaction yetişemeyince write stall. |
| **Skip List** | Olasılıksal kuleler ve arama yolu: ölçülen karşılaştırma ile beklenen `log₁/ₚ(n)` ve yükselme olasılığı `p`'nin hız/bellek takası. |
| **Trie** | Önek ağacı: paylaşılan önekler, önekle otomatik tamamlama, dal budamalı silme ve önek paylaşımının sağladığı bellek tasarrufu. |

Ortak özellikler: **hazır senaryolar**, **canlı olay günlüğü**, kaydırma/yakınlaştırma ve otomatik sığdırmalı kamera,
noktalı ızgara ve Load Balancer ile Rate Limiter için senkronize **yan yana karşılaştırma** (iki algoritma, aynı trafik,
tek sanal saat). Her görünümde bir **Paylaş** düğmesi vardır: modül, senaryo ve karşılaştırma modu URL'deki `#` kısmında
tutulur, bağlantı aynı kurulumu yeniden açar. **Kurulum dosyası** bölümü, modüle gönderilen komutları (ayar, senaryo,
işlem) JSON olarak dışa aktarır ve sonra yeniden oynatır.

## Mimari

Katmanlar arasında tek yönlü bağımlılık vardır ve bu kural yalnızca gelenekle değil ESLint ile (`no-restricted-imports`)
zorlanır. Diyagram ve ayrıntılar için [English README](./README.md#architecture) bölümüne bakın.

- `core/`: saf TypeScript simülasyonlar; React, DOM, zamanlayıcı ve `Math.random` yok. Tohumlu rastgelelik ve sanal zaman
  sayesinde deterministik ve tarayıcısız test edilebilir.
- `runtime/`: gerçek kareleri simülasyon zamanına çevirir (rAF döngüsü, sanal saat, sabit adım).
- `renderer/`: anlık görüntüyü canvas'a çizer; kamera ve modül başına bir çizici.
- `ui/`, `modules/`, `state/`: React kabuğu.

**Neden `tick(dt)` ve Canvas 2D?** Zaman simülasyona girdi olarak verildiği için duraklatma, hız çarpanı, sıfırlama ve
yan yana karşılaştırma neredeyse bedavadır ve her davranış testle doğrulanabilir. Yoğun bir load balancer'da binin
üzerinde paket hareket eder; canvas'ta bunu çizmek karede birkaç yüz mikrosaniye sürer, SVG/DOM'da ise binlerce canlı
düğüm ve her karede React uzlaştırması demektir.

## Kurulum

Node.js 20.19+ veya 22.12+ gerekir (Vite 8).

```bash
git clone https://github.com/lurushu/interactive-system-simulator.git
cd interactive-system-simulator
npm install
npm run dev        # http://localhost:5173
```

`npm test` testleri, `npm run lint` ESLint'i, `npm run build` tip denetimi ve üretim derlemesini çalıştırır.
Klavye: `Boşluk` duraklat/devam · `R` sıfırla · `+` / `-` hız · `←` / `→` B-Tree adımları.

## Yayınlama

Derleme çıktısı statik bir sitedir ve göreli taban yolu kullanır (`base: './'`), bu yüzden aynı çıktı hem alan adı
kökünde hem alt yolda çalışır. **Vercel:** depoyu içe aktarmak yeterlidir. **GitHub Pages:** *Settings → Pages → Source*
altında **GitHub Actions**'ı seçin; `.github/workflows/deploy.yml` her `main` gönderiminde test, derleme ve yayını yapar.
