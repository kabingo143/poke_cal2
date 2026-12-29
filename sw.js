// キャッシュ名（変更すると古いキャッシュが破棄される）
const CACHE = 'poke-dmg-static-v2';

// 事前キャッシュするファイル（オフライン用）
const STATIC_FILES = [
  './pokemon.js',
  './waza.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './pokemon_ng.js'
];

// インストール時：静的ファイルをキャッシュ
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

// ネットワーク優先：オンラインなら常に最新を取得してキャッシュ更新、失敗時のみキャッシュを使う
function networkFirst(req){
  // no-cache でブラウザのHTTPキャッシュに古いファイルが残っていても再確認させる
  return fetch(req, { cache: 'no-cache' })
    .then(res => {
      if(res && res.ok){
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(req, clone));
      }
      return res;
    })
    .catch(() => caches.match(req));   // オフライン時はキャッシュから
}

// キャッシュ優先：キャッシュになければネット取得して保存（アイコン等の変わらないファイル用）
function cacheFirst(req){
  return caches.match(req).then(cached => {
    if(cached) return cached;
    return fetch(req).then(res => {
      if(res && res.ok){
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(req, clone));
      }
      return res;
    });
  });
}

// フェッチ戦略：
// - HTML と データ(.js) → ネットワーク優先（更新が即反映される）
// - その他（アイコン・manifest） → キャッシュ優先
self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const isHtml = url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  const isJs   = url.pathname.endsWith('.js');

  e.respondWith((isHtml || isJs) ? networkFirst(e.request) : cacheFirst(e.request));
});
