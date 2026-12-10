import { MB } from '@/utils/validation';

const IMAGE = ['image/jpeg', 'image/png', 'image/webp'];
const VIDEO = ['video/mp4', 'video/webm'];
const DOCS = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];

/** What a picker lists and accepts. Private kinds upload to their own protected collection. */
export const KINDS = {
  image: { label: 'images', types: IMAGE, resourceType: 'image', purpose: 'content', hint: 'JPG, PNG or WebP up to 5 MB' },
  video: { label: 'videos', types: VIDEO, resourceType: 'video', purpose: 'content', hint: 'MP4 or WebM up to 50 MB' },
  visual: { label: 'photos and videos', types: [...IMAGE, ...VIDEO], resourceType: '', purpose: 'content', only: ['image', 'video'], hint: 'Images up to 5 MB, videos up to 50 MB' },
  attachment: { label: 'documents', types: [...DOCS, ...IMAGE], resourceType: '', purpose: 'document', only: ['raw', 'image'], hint: 'PDF, DOCX, XLSX or an image up to 30 MB' },
  'private-document': { label: 'library files', types: [...DOCS, ...IMAGE], resourceType: '', purpose: 'private-document', listPurpose: 'private-document', hint: 'PDF, DOCX, XLSX or an image up to 30 MB' },
  'record-document': { label: 'record files', types: [...DOCS, ...IMAGE], resourceType: '', purpose: 'record-document', listPurpose: 'record-document', hint: 'Private. PDF, DOCX, XLSX or an image up to 30 MB' },
  any: { label: 'files', types: [...IMAGE, ...VIDEO, ...DOCS], resourceType: '', purpose: 'content', hint: 'Images 5 MB, videos 50 MB, documents 30 MB' },
};

const DOCUMENT_PURPOSES = ['document', 'private-document', 'record-document'];
/** Documents may be 30 MB. Images are 5 MB unless they are uploaded to the document or library collections. */
export const limitFor = (type, purpose = '') => (type.startsWith('video/') ? 50 * MB : type.startsWith('image/') && !DOCUMENT_PURPOSES.includes(purpose) ? 5 * MB : 30 * MB);
/** Word and Excel files and PDFs belong to the public document collection when uploaded "any". */
export const purposeFor = (kind, file) => (kind === 'any' && file.type.startsWith('application/') ? 'document' : KINDS[kind].purpose);
