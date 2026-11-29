export type VideoProvider = 'youtube' | 'rutube' | 'vk';
export type ParsedVideo = { provider: VideoProvider; embedUrl: string; originalUrl: string; label: string };

export function parseVideoUrl(raw: string): ParsedVideo | null {
  try {
    const url = new URL(raw.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'youtu.be' || host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
      let id = host === 'youtu.be' ? url.pathname.split('/').filter(Boolean)[0] : url.searchParams.get('v');
      if (!id && url.pathname.includes('/embed/')) id = url.pathname.split('/embed/')[1]?.split('/')[0];
      if (!id && url.pathname.includes('/shorts/')) id = url.pathname.split('/shorts/')[1]?.split('/')[0];
      if (!id) return null;
      const start = url.searchParams.get('t') || url.searchParams.get('start');
      const seconds = start ? (Number(start.replace('s', '')) || 0) : 0;
      const params = new URLSearchParams({ enablejsapi: '1', playsinline: '1', rel: '0' });
      if (typeof window !== 'undefined' && window.location?.origin) params.set('origin', window.location.origin);
      if (seconds > 0) params.set('start', String(seconds));
      return { provider: 'youtube', embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(id)}?${params}`, originalUrl: raw, label: 'YouTube' };
    }

    if (host === 'rutube.ru' || host.endsWith('.rutube.ru')) {
      const match = url.pathname.match(/\/(?:video|shorts)\/([a-f0-9]{20,})/i);
      if (!match) return null;
      return { provider: 'rutube', embedUrl: `https://rutube.ru/play/embed/${match[1]}`, originalUrl: raw, label: 'RUTUBE' };
    }

    if (host === 'vk.com' || host.endsWith('.vk.com') || host === 'vkvideo.ru' || host.endsWith('.vkvideo.ru')) {
      const match = url.pathname.match(/\/(?:video|clip)(-?\d+)_(\d+)/i);
      if (!match) return null;
      const params = new URLSearchParams({ oid: match[1], id: match[2], js_api: '1' });
      const hash = url.searchParams.get('hash');
      if (hash) params.set('hash', hash);
      return { provider: 'vk', embedUrl: `https://vk.com/video_ext.php?${params.toString()}`, originalUrl: raw, label: 'VK Видео' };
    }
    return null;
  } catch {
    return null;
  }
}
