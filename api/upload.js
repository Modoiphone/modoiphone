// Da permiso para subir fotos y videos directo a Vercel Blob, solo con el código de admin.
import { handleUpload } from '@vercel/blob/client';

async function handler(request) {
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'bad_json' }, { status: 400 }); }
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const want = process.env.ADMIN_CODE || '';
        if (!want || clientPayload !== want) throw new Error('Código de administrador incorrecto');
        return {
          allowedContentTypes: ['image/*', 'video/*'],
          maximumSizeInBytes: 200 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(json);
  } catch (e) {
    return Response.json({ error: String((e && e.message) || e) }, { status: 400 });
  }
}

// Vercel usa estas exportaciones (formato estándar de la web).
export const POST = handler;
