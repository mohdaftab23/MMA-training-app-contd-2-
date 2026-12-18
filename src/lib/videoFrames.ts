export interface ExtractedFrame {
  timeSec: number;
  timeLabel: string;
  dataUrl: string;
  dataBase64: string;
  mimeType: 'image/jpeg';
}

export interface VideoExtractionResult {
  durationSec: number;
  width: number;
  height: number;
  frames: ExtractedFrame[];
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Extracts up to 5 evenly spaced keyframes directly in the browser using HTMLVideoElement + Canvas.
 * Keeps payloads compact for fast serverless analysis and lets users preview key moments locally.
 */
export async function extractKeyframesFromVideo(
  file: File,
  targetFrames = 5
): Promise<VideoExtractionResult> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.crossOrigin = 'anonymous';
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Video metadata timed out.')), 12000);
      video.onloadedmetadata = () => {
        clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timeout);
        reject(new Error('Could not decode this video format. Try MP4 or WebM.'));
      };
    });

    const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
    const maxW = 540;
    const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
    const width = Math.max(160, Math.round((video.videoWidth || 480) * scale));
    const height = Math.max(120, Math.round((video.videoHeight || 360) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    const count = Math.max(1, Math.min(6, targetFrames));
    const fractions = count === 1 ? [0.5] : Array.from({ length: count }, (_, i) => 0.08 + (i * 0.84) / (count - 1));
    const frames: ExtractedFrame[] = [];

    for (const frac of fractions) {
      const timeSec = Math.min(Math.max(0.05, durationSec * frac), Math.max(0.05, durationSec - 0.05));
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => resolve(), 3500);
        const onSeeked = () => {
          clearTimeout(timer);
          video.removeEventListener('seeked', onSeeked);
          resolve();
        };
        const onErr = () => {
          clearTimeout(timer);
          video.removeEventListener('error', onErr);
          reject(new Error('Failed seeking video frame.'));
        };
        video.addEventListener('seeked', onSeeked);
        video.addEventListener('error', onErr);
        video.currentTime = timeSec;
      });

      ctx.drawImage(video, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      const base64 = dataUrl.split(',')[1] ?? '';
      frames.push({
        timeSec,
        timeLabel: formatTime(timeSec),
        dataUrl,
        dataBase64: base64,
        mimeType: 'image/jpeg',
      });
    }

    return {
      durationSec: Math.round(durationSec * 10) / 10,
      width: video.videoWidth || width,
      height: video.videoHeight || height,
      frames,
    };
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
