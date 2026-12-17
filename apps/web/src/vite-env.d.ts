/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FEED_MODE?: 'stomp' | 'demo';
  readonly VITE_PRICE_FEED_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
