import "server-only";

// Azure Cognitive Services — Speech (Text-to-Speech).
// Credentials from AZURE_SPEECH_KEY / AZURE_SPEECH_REGION.
// The v1 REST endpoint takes SSML and returns MP3 directly; long text is
// split into chunks and the resulting MP3 buffers concatenated.

const MAX_CHARS = 1800;

// voiceType 0 = female, 1 = male — matches the generateAudio tool.
const VOICES: Record<number, string> = {
  0: "zh-CN-XiaoxiaoNeural",
  1: "zh-CN-YunxiNeural",
};

function escapeXml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Split text into chunks within a safe per-request size, on sentence boundaries. */
export function chunkText(text: string, max = MAX_CHARS): string[] {
  const segments = text.replace(/\r/g, "").split(/(?<=[。！？.!?\n;；])/);
  const chunks: string[] = [];
  let current = "";

  for (const segment of segments) {
    if (!segment) {
      continue;
    }
    if (current.length + segment.length > max) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      if (segment.length > max) {
        for (let i = 0; i < segment.length; i += max) {
          chunks.push(segment.slice(i, i + max));
        }
      } else {
        current = segment;
      }
    } else {
      current += segment;
    }
  }
  if (current.trim()) {
    chunks.push(current);
  }
  return chunks.filter((c) => c.trim().length > 0);
}

async function ssmlToSpeech(text: string, voice: string): Promise<Buffer> {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!(key && region)) {
    throw new Error(
      "AZURE_SPEECH_KEY / AZURE_SPEECH_REGION are not configured"
    );
  }

  const ssml = `<speak version="1.0" xml:lang="zh-CN"><voice xml:lang="zh-CN" name="${voice}">${escapeXml(
    text
  )}</voice></speak>`;

  const response = await fetch(
    `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "loom",
      },
      body: ssml,
    }
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Azure TTS ${response.status}: ${detail.slice(0, 200)}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

/** Synthesize arbitrary-length text to a single MP3 buffer. */
export async function synthesize(text: string, voiceType = 0): Promise<Buffer> {
  const voice = VOICES[voiceType] ?? VOICES[0];
  const chunks = chunkText(text);
  if (chunks.length === 0) {
    throw new Error("No text to synthesize");
  }
  const buffers: Buffer[] = [];
  for (const chunk of chunks) {
    buffers.push(await ssmlToSpeech(chunk, voice));
  }
  return Buffer.concat(buffers);
}
