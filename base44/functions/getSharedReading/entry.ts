import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Public, read-only lookup behind /r/<share_id>. Anyone with the link may call it, signed in
// or not, so it returns a reading only when its owner left it public, and only the fields a
// reader needs: never the record id, the owner, or any other metadata.

const SHARE_ID = /^[A-Za-z0-9_-]{16,64}$/;
const PUBLIC_FIELDS = [
  'share_id',
  'query',
  'domain',
  'thesis',
  'summary',
  'confidence',
  'verdict',
  'nodes',
  'edges',
  'sources',
  'node_count',
  'created_date',
];

const notFound = () => Response.json({ error: 'This reading is not public.' }, { status: 404 });

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const shareId = typeof body?.share_id === 'string' ? body.share_id.trim() : '';
    if (!SHARE_ID.test(shareId)) return notFound();

    const found = await base44.asServiceRole.entities.Reading.filter({ share_id: shareId });
    const list = Array.isArray(found) ? found : found?.items || [];
    const record = list.find((item: any) => item?.share_id === shareId);
    if (!record || record.is_public !== true) return notFound();

    const reading: Record<string, unknown> = {};
    for (const field of PUBLIC_FIELDS) {
      if (record[field] !== undefined) reading[field] = record[field];
    }
    return Response.json({ reading });
  } catch (error) {
    return Response.json({ error: error?.message || 'Could not load this reading.' }, { status: 500 });
  }
}
