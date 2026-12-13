import { FILE_TYPES, MAX_FILE_BYTES, type AttachmentMeta, type AttachmentData } from './attachments';

export function validateFileAttachment(name: string, base64: string): { meta: AttachmentMeta; data: AttachmentData } {
  const extension = name.split('.').pop()?.toLowerCase() as keyof typeof FILE_TYPES;
  if (!Object.hasOwn(FILE_TYPES,extension) || /[\\/\u0000-\u001f\u007f]/.test(name)) throw new Error('Choose a PDF, Word (.docx), PNG or JPEG file.');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 !== 0) throw new Error('Invalid file encoding.');
  const bytes = Buffer.from(base64,'base64');
  if (!bytes.length || bytes.length > MAX_FILE_BYTES || bytes.toString('base64') !== base64) throw new Error('File must be at most 2 MB.');
  const expected = extension === 'pdf' ? Buffer.from('%PDF-') : extension === 'docx' ? Buffer.from([0x50,0x4b,0x03,0x04]) : extension === 'png' ? Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]) : Buffer.from([0xff,0xd8,0xff]);
  if (!bytes.subarray(0,expected.length).equals(expected)) throw new Error('The file content does not match its extension.');
  return { meta: {kind:'file',title:name,detail:Math.ceil(bytes.length/1024)+' KB',mime:FILE_TYPES[extension],size:bytes.length}, data:{kind:'file',base64} };
}
