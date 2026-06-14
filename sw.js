// キャッシュ名（静的ファイル用）
const CACHE = 'poke-dmg-static-v1';

// キャッシュする静的ファイル（データファイルのみ）
// index.htmlは常にネットから取得するためここには含めない
const STATIC_FILES = [
  './pokemon.js',
  './waza.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './pokemon_ng.js'
];

// インストール時：静的ファイルのみキャッシュ
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(STATIC_FILES))
      .then(() => self.skipWaiting())
  );
});

// アクティベート時：古いキャッシュを削除
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// フェッチ戦略：
// - index.html → ネットワーク優先（失敗時のみキャッシュ）
// - その他    → キャッシュ優先（なければネット取得してキャッシュ）
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const isHtml = url.pathname.endsWith('.html') || url.pathname.endsWith('/');

  if (isHtml) {
    // index.html は常にネットワークから取得し、オフライン時のみキャッシュ利用
    e.respondWith(
      fetch(e.request)
        .then(res => {
          // 取得成功したらキャッシュを更新して返す
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
          return res;
        })
        .catch(() => caches.match(e.request)) // オフライン時はキャッシュから
    );
  } else {
    // 静的ファイルはキャッシュ優先
    e.respondWith(
      caches.match(e.request).then(cached => {
        if (cached) return cached;
        // キャッシュになければネットから取得してキャッシュに保存
        return fetch(e.request).then(res => {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
          return res;
        });
      })
    );
  }
});
