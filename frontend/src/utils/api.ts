import axios from 'axios';

// Change this to your backend IP when running on device
export const BASE_URL = 'http://192.168.73.34:8000'; // Linked to local computer IP

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

export interface UploadResult {
  file_id: string;
  filename: string;
  image_url: string;
  width: number;
  height: number;
  corners: {
    detected: boolean;
    corners: Array<{ x: number; y: number }>;
  };
}

export interface ProcessResult {
  file_id: string;
  processed_url: string;
  filter_type: string;
}

export interface OCRResult {
  text: string;
  confidence: number;
  word_count: number;
  error?: string;
}

export interface DocumentPage {
  id: string;
  image_url: string;
  processed_url?: string;
  filter_applied: string;
  created_at: string;
}

export interface Document {
  id: string;
  name: string;
  pages: DocumentPage[];
  created_at: string;
  updated_at: string;
}

export const ScanAPI = {
  async uploadImage(uri: string): Promise<UploadResult> {
    const formData = new FormData();
    formData.append('file', {
      uri,
      type: 'image/jpeg',
      name: 'scan.jpg',
    } as any);
    const res = await api.post('/api/scan/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async processImage(
    fileId: string,
    filterType: string,
    corners?: Array<{ x: number; y: number }>,
  ): Promise<ProcessResult> {
    const formData = new FormData();
    formData.append('filter_type', filterType);
    if (corners) {
      const [tl, tr, br, bl] = corners;
      formData.append('tl_x', String(tl.x));
      formData.append('tl_y', String(tl.y));
      formData.append('tr_x', String(tr.x));
      formData.append('tr_y', String(tr.y));
      formData.append('br_x', String(br.x));
      formData.append('br_y', String(br.y));
      formData.append('bl_x', String(bl.x));
      formData.append('bl_y', String(bl.y));
    }
    const res = await api.post(`/api/scan/process/${fileId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async applyFilter(fileId: string, filterType: string): Promise<{ filtered_url: string }> {
    const formData = new FormData();
    formData.append('filter_type', filterType);
    const res = await api.post(`/api/scan/filter/${fileId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

export const DocumentAPI = {
  async list(): Promise<Document[]> {
    const res = await api.get('/api/documents/');
    return res.data.documents;
  },

  async create(name: string): Promise<Document> {
    const res = await api.post(`/api/documents/?name=${encodeURIComponent(name)}`);
    return res.data;
  },

  async get(docId: string): Promise<Document> {
    const res = await api.get(`/api/documents/${docId}`);
    return res.data;
  },

  async rename(docId: string, name: string): Promise<Document> {
    const res = await api.put(`/api/documents/${docId}/rename?name=${encodeURIComponent(name)}`);
    return res.data;
  },

  async addPage(
    docId: string,
    imageUrl: string,
    processedUrl?: string,
    filterApplied?: string,
  ): Promise<DocumentPage> {
    const params = new URLSearchParams({ image_url: imageUrl });
    if (processedUrl) params.append('processed_url', processedUrl);
    if (filterApplied) params.append('filter_applied', filterApplied);
    const res = await api.post(`/api/documents/${docId}/pages?${params}`);
    return res.data;
  },

  async deletePage(docId: string, pageId: string): Promise<void> {
    await api.delete(`/api/documents/${docId}/pages/${pageId}`);
  },

  async delete(docId: string): Promise<void> {
    await api.delete(`/api/documents/${docId}`);
  },
};

export const OCRAPI = {
  async extract(fileId: string, language = 'eng'): Promise<OCRResult> {
    const res = await api.post(`/api/ocr/${fileId}?language=${language}`);
    return res.data;
  },
};

export const ExportAPI = {
  getPDFUrl(docId: string): string {
    return `${BASE_URL}/api/export/pdf/${docId}`;
  },
  getSinglePDFUrl(fileId: string): string {
    return `${BASE_URL}/api/export/pdf/single/${fileId}`;
  },
};

export default api;
